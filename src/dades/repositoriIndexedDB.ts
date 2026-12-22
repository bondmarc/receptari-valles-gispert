import {
  comprovaCategoria,
  comprovaUnitat,
  receptesAmbCategoria,
  receptesAmbUnitat,
  textEnUs,
  type Comprovacio,
} from '../domini/configuracio'
import { mou } from '../domini/formulari'
import { ErrorDades, type FotosNoves, type Repositori } from './repositori'
import type { Categoria, DadesRecepta, Pas, Recepta, Unitat } from './tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from './valorsInicials'

/*
 * Versió de l'estructura de la base de dades. 1: fase 1. 2: conversions de g, kg, ml i L.
 * 3: fotos. 4: es treuen les fotos dels passos.
 * Un dispositiu que ja ha passat a una versió no pot tornar a obrir l'app amb una d'anterior.
 */
const VERSIO = 4

/** Es guarden els bytes, i no el Blob, perquè alguns Safari han tingut errors desant Blobs. */
interface FotoDesada {
  id: string
  tipus: string
  bytes: ArrayBuffer
}

/** Converteix una petició d'IndexedDB (que funciona amb esdeveniments) en una promesa. */
function resultat<T>(peticio: IDBRequest<T>): Promise<T> {
  return new Promise((resol, rebutja) => {
    peticio.onsuccess = () => resol(peticio.result)
    peticio.onerror = () => rebutja(peticio.error)
  })
}

/** Espera que la transacció s'hagi escrit de veritat, no només que s'hagi acceptat la petició. */
function acabada(transaccio: IDBTransaction): Promise<void> {
  return new Promise((resol, rebutja) => {
    transaccio.oncomplete = () => resol()
    transaccio.onabort = () =>
      rebutja(
        transaccio.error?.name === 'QuotaExceededError'
          ? new ErrorDades(
              "No s'ha desat: no queda prou espai al dispositiu. Allibera espai o treu alguna foto, i torna-ho a provar.",
            )
          : transaccio.error,
      )
  })
}

/** Pas de la versió 1 a la 2. No toca les receptes ni les categories. */
function afegeixConversions(unitats: IDBObjectStore) {
  for (const { id, conversio } of UNITATS_INICIALS) {
    if (!conversio) continue
    const lectura: IDBRequest<Unitat | undefined> = unitats.get(id)
    lectura.onsuccess = () => {
      if (lectura.result) unitats.put({ ...lectura.result, conversio })
    }
  }
}

/**
 * Pas de la versió 3 a la 4: esborra les fotos dels passos i els passos que només tenien foto. No
 * toca res més: ni els textos, ni la foto del plat, ni les dates.
 */
function treuFotosDelsPassos(receptes: IDBObjectStore, fotos: IDBObjectStore) {
  type ReceptaV3 = Omit<Recepta, 'passos'> & { passos: (Pas & { fotoId?: string })[] }
  const lectura: IDBRequest<ReceptaV3[]> = receptes.getAll()
  lectura.onsuccess = () => {
    for (const recepta of lectura.result) {
      const idsPassos = recepta.passos.flatMap(({ fotoId }) => fotoId ?? [])
      if (idsPassos.length === 0) continue
      idsPassos.forEach((id) => fotos.delete(id))
      const passos = recepta.passos
        .map(({ id, text }): Pas => ({ id, text }))
        .filter((pas) => pas.text)
      receptes.put({ ...recepta, passos })
    }
  }
}

function obreBase(nom: string): Promise<IDBDatabase> {
  const peticio = indexedDB.open(nom, VERSIO)
  peticio.onupgradeneeded = ({ oldVersion }) => {
    const base = peticio.result
    const magatzem = (nomMagatzem: string) => peticio.transaction!.objectStore(nomMagatzem)
    // Les receptes d'abans de la versió 3 no es toquen: simplement, no tenen fotos.
    if (oldVersion < 3) base.createObjectStore('fotos', { keyPath: 'id' })
    if (oldVersion === 1) afegeixConversions(magatzem('unitats'))
    if (oldVersion === 3) treuFotosDelsPassos(magatzem('receptes'), magatzem('fotos'))
    if (oldVersion > 0) return

    base.createObjectStore('receptes', { keyPath: 'id' })
    const categories = base.createObjectStore('categories', { keyPath: 'id' })
    const unitats = base.createObjectStore('unitats', { keyPath: 'id' })
    CATEGORIES_INICIALS.forEach((categoria) => categories.add(categoria))
    UNITATS_INICIALS.forEach((unitat) => unitats.add(unitat))
  }
  return resultat(peticio)
}

const perOrdre = (a: { ordre: number }, b: { ordre: number }) => a.ordre - b.ordre

const totsElsDe = <T>(transaccio: IDBTransaction, magatzem: string): Promise<T[]> =>
  resultat<T[]>(transaccio.objectStore(magatzem).getAll())

/** Retorna les dades comprovades o rebutja l'operació amb el missatge per a l'usuari. */
function exigeix<T>({ dades, error }: Comprovacio<T>): T {
  if (error !== undefined) throw new ErrorDades(error)
  return dades as T
}

const seguentOrdre = (elements: { ordre: number }[]) =>
  Math.max(0, ...elements.map((element) => element.ordre)) + 1

/** Separa l'element que es vol canviar de la resta. Falla si ja no hi és. */
function separa<T extends { id: string }>(elements: T[], id: string): [T, T[]] {
  const element = elements.find((e) => e.id === id)
  if (!element) throw new ErrorDades("Aquest element ja no existeix: s'ha esborrat.")
  return [element, elements.filter((e) => e.id !== id)]
}

/** Evita receptes òrfenes si l'element s'ha esborrat des d'una altra pestanya. */
async function exigeixReferencies(transaccio: IDBTransaction, dades: DadesRecepta) {
  const categories = await totsElsDe<Categoria>(transaccio, 'categories')
  if (!categories.some((c) => c.id === dades.categoriaId))
    throw new ErrorDades("La categoria triada s'ha esborrat. Tria'n una altra.")
  const unitats = await totsElsDe<Unitat>(transaccio, 'unitats')
  const perduda = dades.ingredients.find(
    (i) => i.unitatId !== null && !unitats.some((u) => u.id === i.unitatId),
  )
  if (perduda)
    throw new ErrorDades(
      `La unitat de l'ingredient «${perduda.nom}» s'ha esborrat. Tria'n una altra.`,
    )
}

/** Identificadors de totes les imatges d'una recepta. */
const idsFotos = ({ foto }: DadesRecepta): string[] => (foto ? [foto.id, foto.miniaturaId] : [])

/** S'ha de fer abans d'obrir la transacció, que es tanca sola si s'espera una altra cosa. */
function preparaFotos(dades: DadesRecepta, noves: FotosNoves): Promise<FotoDesada[]> {
  const fetesServir = new Set(idsFotos(dades))
  return Promise.all(
    [...noves]
      .filter(([id]) => fetesServir.has(id))
      .map(async ([id, blob]) => ({ id, tipus: blob.type, bytes: await blob.arrayBuffer() })),
  )
}

/** Evita que una recepta es quedi amb una foto esborrada des d'una altra pestanya. */
async function exigeixFotos(
  transaccio: IDBTransaction,
  dades: DadesRecepta,
  noves: readonly FotoDesada[],
) {
  const desades = new Set(await resultat(transaccio.objectStore('fotos').getAllKeys()))
  if (idsFotos(dades).some((id) => !desades.has(id) && !noves.some((foto) => foto.id === id)))
    throw new ErrorDades(
      "Alguna foto s'ha esborrat des d'una altra finestra. Treu-la o torna-la a afegir.",
    )
}

/*
 * Les comprovacions i l'escriptura van sempre dins la mateixa transacció: així, dues pestanyes
 * obertes alhora no es poden trepitjar.
 */
const TOTS = ['receptes', 'categories', 'unitats', 'fotos']

export function creaRepositoriIndexedDB(nomBase = 'receptari'): Repositori {
  let connexio: Promise<IDBDatabase> | undefined

  function base(): Promise<IDBDatabase> {
    connexio ??= obreBase(nomBase).then(
      (oberta) => {
        // Si una altra pestanya porta una versió més nova de l'app, li deixem actualitzar la base.
        oberta.onversionchange = () => {
          oberta.close()
          connexio = undefined
        }
        oberta.onclose = () => {
          connexio = undefined
        }
        return oberta
      },
      (error: unknown) => {
        connexio = undefined
        throw error
      },
    )
    return connexio
  }

  async function llegeixTot<T>(magatzem: string): Promise<T[]> {
    return totsElsDe<T>((await base()).transaction(magatzem), magatzem)
  }

  return {
    async llistaReceptes() {
      const receptes = await llegeixTot<Recepta>('receptes')
      return receptes.sort((a, b) => a.titol.localeCompare(b.titol, 'ca'))
    },

    async obteRecepta(id) {
      const transaccio = (await base()).transaction('receptes')
      return resultat<Recepta | undefined>(transaccio.objectStore('receptes').get(id))
    },

    async creaRecepta(dades, fotosNoves = new Map()) {
      const fotos = await preparaFotos(dades, fotosNoves)
      const ara = new Date().toISOString()
      const recepta: Recepta = {
        ...dades,
        id: crypto.randomUUID(),
        creadaEl: ara,
        modificadaEl: ara,
      }
      const transaccio = (await base()).transaction(TOTS, 'readwrite')
      await exigeixReferencies(transaccio, dades)
      await exigeixFotos(transaccio, dades, fotos)
      transaccio.objectStore('receptes').add(recepta)
      fotos.forEach((foto) => transaccio.objectStore('fotos').add(foto))
      await acabada(transaccio)
      return recepta
    },

    async actualitzaRecepta(id, dades, fotosNoves = new Map()) {
      const fotos = await preparaFotos(dades, fotosNoves)
      const transaccio = (await base()).transaction(TOTS, 'readwrite')
      const magatzem = transaccio.objectStore('receptes')
      const anterior = await resultat<Recepta | undefined>(magatzem.get(id))
      if (!anterior) throw new Error('La recepta ja no existeix.')
      await exigeixReferencies(transaccio, dades)
      await exigeixFotos(transaccio, dades, fotos)
      // Sense copiar tota l'anterior: si s'ha tret la foto del plat, hi tornaria a sortir.
      const recepta: Recepta = {
        ...dades,
        id,
        creadaEl: anterior.creadaEl,
        modificadaEl: new Date().toISOString(),
      }
      magatzem.put(recepta)
      const magatzemFotos = transaccio.objectStore('fotos')
      const encaraHiSon = new Set(idsFotos(dades))
      idsFotos(anterior)
        .filter((idFoto) => !encaraHiSon.has(idFoto))
        .forEach((idFoto) => magatzemFotos.delete(idFoto))
      fotos.forEach((foto) => magatzemFotos.add(foto))
      await acabada(transaccio)
      return recepta
    },

    async esborraRecepta(id) {
      const transaccio = (await base()).transaction(['receptes', 'fotos'], 'readwrite')
      const magatzem = transaccio.objectStore('receptes')
      const recepta = await resultat<Recepta | undefined>(magatzem.get(id))
      magatzem.delete(id)
      if (recepta)
        idsFotos(recepta).forEach((idFoto) => transaccio.objectStore('fotos').delete(idFoto))
      await acabada(transaccio)
    },

    async obteFoto(id) {
      const transaccio = (await base()).transaction('fotos')
      const foto = await resultat<FotoDesada | undefined>(transaccio.objectStore('fotos').get(id))
      return foto && new Blob([foto.bytes], { type: foto.tipus })
    },

    async llistaCategories() {
      return (await llegeixTot<Categoria>('categories')).sort(perOrdre)
    },

    async creaCategoria(dades) {
      const transaccio = (await base()).transaction('categories', 'readwrite')
      const categories = await totsElsDe<Categoria>(transaccio, 'categories')
      const nova: Categoria = {
        ...exigeix(comprovaCategoria(dades, categories)),
        id: crypto.randomUUID(),
        ordre: seguentOrdre(categories),
      }
      transaccio.objectStore('categories').add(nova)
      await acabada(transaccio)
    },

    async actualitzaCategoria(id, dades) {
      const transaccio = (await base()).transaction('categories', 'readwrite')
      const [anterior, altres] = separa(await totsElsDe<Categoria>(transaccio, 'categories'), id)
      const { nom } = exigeix(comprovaCategoria(dades, altres))
      transaccio.objectStore('categories').put({ ...anterior, nom })
      await acabada(transaccio)
    },

    async mouCategoria(id, direccio) {
      const transaccio = (await base()).transaction('categories', 'readwrite')
      const magatzem = transaccio.objectStore('categories')
      const categories = (await totsElsDe<Categoria>(transaccio, 'categories')).sort(perOrdre)
      const index = categories.findIndex((c) => c.id === id)
      mou(categories, index, direccio).forEach((categoria, posicio) =>
        magatzem.put({ ...categoria, ordre: posicio + 1 }),
      )
      await acabada(transaccio)
    },

    async esborraCategoria(id) {
      const transaccio = (await base()).transaction(['receptes', 'categories'], 'readwrite')
      const enUs = receptesAmbCategoria(await totsElsDe<Recepta>(transaccio, 'receptes'), id)
      if (enUs > 0) throw new ErrorDades(textEnUs(enUs))
      const [, altres] = separa(await totsElsDe<Categoria>(transaccio, 'categories'), id)
      if (altres.length === 0)
        throw new ErrorDades("No es pot esborrar: hi ha d'haver almenys una categoria.")
      transaccio.objectStore('categories').delete(id)
      await acabada(transaccio)
    },

    async llistaUnitats() {
      return (await llegeixTot<Unitat>('unitats')).sort(perOrdre)
    },

    async creaUnitat(dades) {
      const transaccio = (await base()).transaction('unitats', 'readwrite')
      const unitats = await totsElsDe<Unitat>(transaccio, 'unitats')
      const nova: Unitat = {
        ...exigeix(comprovaUnitat(dades, unitats)),
        id: crypto.randomUUID(),
        ordre: seguentOrdre(unitats),
      }
      transaccio.objectStore('unitats').add(nova)
      await acabada(transaccio)
    },

    async actualitzaUnitat(id, dades) {
      const transaccio = (await base()).transaction('unitats', 'readwrite')
      const [anterior, altres] = separa(await totsElsDe<Unitat>(transaccio, 'unitats'), id)
      const { nom, plural } = exigeix(comprovaUnitat(dades, altres))
      const unitat: Unitat = { ...anterior, nom, plural }
      transaccio.objectStore('unitats').put(unitat)
      await acabada(transaccio)
    },

    async esborraUnitat(id) {
      const transaccio = (await base()).transaction(['receptes', 'unitats'], 'readwrite')
      const enUs = receptesAmbUnitat(await totsElsDe<Recepta>(transaccio, 'receptes'), id)
      if (enUs > 0) throw new ErrorDades(textEnUs(enUs))
      transaccio.objectStore('unitats').delete(id)
      await acabada(transaccio)
    },
  }
}
