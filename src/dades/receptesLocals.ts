import { blobDeFoto, creaConnexio, resultat, totsElsDe, type FotoDesada } from './indexedDB'
import type { Categoria, Pas, Recepta, Unitat } from './tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from './valorsInicials'

/*
 * Receptes d'abans de la fase 5, que es guardaven només al dispositiu. Ja no s'hi escriu res: només
 * es llegeixen per poder-les pujar al receptari compartit. No s'esborren mai.
 */

/*
 * Versió de l'estructura de la base de dades. 1: fase 1. 2: conversions de g, kg, ml i L.
 * 3: fotos. 4: es treuen les fotos dels passos.
 * Un dispositiu que ja ha passat a una versió no pot tornar a obrir l'app amb una d'anterior.
 */
const VERSIO = 4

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

/** Receptes que es poden incorporar al receptari compartit, amb el que cal per entendre-les. */
export interface Origen {
  receptes: Recepta[]
  categories: Categoria[]
  unitats: Unitat[]
  obteFoto: (id: string) => Promise<Blob | undefined>
}

export type LlegeixLocals = () => Promise<Origen>

export function creaReceptesLocals(nomBase = 'receptari'): LlegeixLocals {
  const base = creaConnexio(() => obreBase(nomBase))
  return async () => {
    const transaccio = (await base()).transaction(['receptes', 'categories', 'unitats'])
    const [receptes, categories, unitats] = await Promise.all([
      totsElsDe<Recepta>(transaccio, 'receptes'),
      totsElsDe<Categoria>(transaccio, 'categories'),
      totsElsDe<Unitat>(transaccio, 'unitats'),
    ])
    return {
      receptes: receptes.sort((a, b) => a.titol.localeCompare(b.titol, 'ca')),
      categories: categories.sort(perOrdre),
      unitats: unitats.sort(perOrdre),
      async obteFoto(id) {
        const fotos = (await base()).transaction('fotos').objectStore('fotos')
        return blobDeFoto(await resultat<FotoDesada | undefined>(fotos.get(id)))
      },
    }
  }
}
