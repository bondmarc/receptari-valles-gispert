import {
  comprovaCategoria,
  comprovaUnitat,
  receptesAmbCategoria,
  receptesAmbUnitat,
  textEnUs,
  type Comprovacio,
} from '../domini/configuracio'
import { mou } from '../domini/formulari'
import { ErrorDades, type Repositori } from './repositori'
import type { Categoria, DadesRecepta, Recepta, Unitat } from './tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from './valorsInicials'

/*
 * Versió de l'estructura de la base de dades. 1: fase 1. 2: conversions de g, kg, ml i L.
 * Un dispositiu que ja ha passat a una versió no pot tornar a obrir l'app amb una d'anterior.
 */
const VERSIO = 2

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
    transaccio.onabort = () => rebutja(transaccio.error)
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

function obreBase(nom: string): Promise<IDBDatabase> {
  const peticio = indexedDB.open(nom, VERSIO)
  peticio.onupgradeneeded = ({ oldVersion }) => {
    if (oldVersion === 1) {
      afegeixConversions(peticio.transaction!.objectStore('unitats'))
      return
    }
    const base = peticio.result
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

/*
 * Les comprovacions i l'escriptura van sempre dins la mateixa transacció: així, dues pestanyes
 * obertes alhora no es poden trepitjar.
 */
const TOTS = ['receptes', 'categories', 'unitats']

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

    async creaRecepta(dades) {
      const ara = new Date().toISOString()
      const recepta: Recepta = {
        ...dades,
        id: crypto.randomUUID(),
        creadaEl: ara,
        modificadaEl: ara,
      }
      const transaccio = (await base()).transaction(TOTS, 'readwrite')
      await exigeixReferencies(transaccio, dades)
      transaccio.objectStore('receptes').add(recepta)
      await acabada(transaccio)
      return recepta
    },

    async actualitzaRecepta(id, dades) {
      const transaccio = (await base()).transaction(TOTS, 'readwrite')
      const magatzem = transaccio.objectStore('receptes')
      const anterior = await resultat<Recepta | undefined>(magatzem.get(id))
      if (!anterior) throw new Error('La recepta ja no existeix.')
      await exigeixReferencies(transaccio, dades)
      const recepta: Recepta = { ...anterior, ...dades, modificadaEl: new Date().toISOString() }
      magatzem.put(recepta)
      await acabada(transaccio)
      return recepta
    },

    async esborraRecepta(id) {
      const transaccio = (await base()).transaction('receptes', 'readwrite')
      transaccio.objectStore('receptes').delete(id)
      await acabada(transaccio)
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
