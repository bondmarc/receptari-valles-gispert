import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Repositori, Situacio } from './dades/repositori'

export type Carrega<T> = { estat: 'carregant' } | { estat: 'error' } | { estat: 'llest'; dades: T }

/**
 * Executa una lectura de dades en obrir la pantalla. `llegeix` ha de ser estable (useCallback).
 * Es repeteix quan canvia `revisio` o es crida `recarrega`; mentrestant, es continuen veient les
 * dades anteriors.
 */
export function useCarrega<T>(
  llegeix: () => Promise<T>,
  revisio = 0,
): Carrega<T> & { recarrega: () => void } {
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
  }, [llegeix, intent, revisio])
  return { ...carrega, recarrega: () => setIntent((n) => n + 1) }
}

/** Sessió i sincronització, sempre al dia. */
export function useSituacio(repositori: Repositori): Situacio {
  return useSyncExternalStore(repositori.escolta, repositori.situacio)
}
