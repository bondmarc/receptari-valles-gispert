import { useEffect, useState } from 'react'

export type Carrega<T> = { estat: 'carregant' } | { estat: 'error' } | { estat: 'llest'; dades: T }

/** Executa una lectura de dades en obrir la pantalla. `llegeix` ha de ser estable (useCallback). */
export function useCarrega<T>(llegeix: () => Promise<T>): Carrega<T> {
  const [carrega, setCarrega] = useState<Carrega<T>>({ estat: 'carregant' })
  useEffect(() => {
    let vigent = true
    llegeix().then(
      (dades) => vigent && setCarrega({ estat: 'llest', dades }),
      (error: unknown) => {
        console.error(error)
        if (vigent) setCarrega({ estat: 'error' })
      },
    )
    return () => {
      vigent = false
    }
  }, [llegeix])
  return carrega
}
