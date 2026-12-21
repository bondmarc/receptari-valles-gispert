import { useEffect, useState } from 'react'

export type Carrega<T> = { estat: 'carregant' } | { estat: 'error' } | { estat: 'llest'; dades: T }

/**
 * Executa una lectura de dades en obrir la pantalla. `llegeix` ha de ser estable (useCallback).
 * `recarrega` la repeteix; mentrestant, es continuen veient les dades anteriors.
 */
export function useCarrega<T>(llegeix: () => Promise<T>): Carrega<T> & { recarrega: () => void } {
  const [intent, setIntent] = useState(0)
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
  }, [llegeix, intent])
  return { ...carrega, recarrega: () => setIntent((n) => n + 1) }
}
