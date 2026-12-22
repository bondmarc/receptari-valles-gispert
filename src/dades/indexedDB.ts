import { ErrorDades } from './repositori'

/** Es guarden els bytes, i no el Blob, perquè alguns Safari han tingut errors desant Blobs. */
export interface FotoDesada {
  id: string
  tipus: string
  bytes: ArrayBuffer
}

export const blobDeFoto = (foto: FotoDesada | undefined) =>
  foto && new Blob([foto.bytes], { type: foto.tipus })

/** El dispositiu no té prou espai per guardar-hi res més. */
export class ErrorEspai extends ErrorDades {}

/** Converteix una petició d'IndexedDB (que funciona amb esdeveniments) en una promesa. */
export function resultat<T>(peticio: IDBRequest<T>): Promise<T> {
  return new Promise((resol, rebutja) => {
    peticio.onsuccess = () => resol(peticio.result)
    peticio.onerror = () => rebutja(peticio.error)
  })
}

/** Espera que la transacció s'hagi escrit de veritat, no només que s'hagi acceptat la petició. */
export function acabada(transaccio: IDBTransaction): Promise<void> {
  return new Promise((resol, rebutja) => {
    transaccio.oncomplete = () => resol()
    transaccio.onabort = () =>
      rebutja(
        transaccio.error?.name === 'QuotaExceededError'
          ? new ErrorEspai('No queda prou espai en aquest dispositiu.')
          : transaccio.error,
      )
  })
}

export const totsElsDe = <T>(transaccio: IDBTransaction, magatzem: string): Promise<T[]> =>
  resultat<T[]>(transaccio.objectStore(magatzem).getAll())

/** Manté oberta una base de dades i la torna a obrir si el navegador la tanca. */
export function creaConnexio(obre: () => Promise<IDBDatabase>): () => Promise<IDBDatabase> {
  let connexio: Promise<IDBDatabase> | undefined
  return () => {
    connexio ??= obre().then(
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
}
