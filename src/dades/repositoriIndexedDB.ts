import type { Repositori } from './repositori'
import type { Categoria, Recepta, Unitat } from './tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from './valorsInicials'

const VERSIO = 1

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

function obreBase(nom: string): Promise<IDBDatabase> {
  const peticio = indexedDB.open(nom, VERSIO)
  peticio.onupgradeneeded = () => {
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
    const transaccio = (await base()).transaction(magatzem)
    return resultat<T[]>(transaccio.objectStore(magatzem).getAll())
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
      const transaccio = (await base()).transaction('receptes', 'readwrite')
      transaccio.objectStore('receptes').add(recepta)
      await acabada(transaccio)
      return recepta
    },

    async actualitzaRecepta(id, dades) {
      const transaccio = (await base()).transaction('receptes', 'readwrite')
      const magatzem = transaccio.objectStore('receptes')
      const anterior = await resultat<Recepta | undefined>(magatzem.get(id))
      if (!anterior) throw new Error('La recepta ja no existeix.')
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

    async llistaUnitats() {
      return (await llegeixTot<Unitat>('unitats')).sort(perOrdre)
    },
  }
}
