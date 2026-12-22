import type { Repositori } from './dades/repositori'
import { pantallaActual } from './navegacio'

/**
 * Temps mínim entre sincronitzacions automàtiques. Tornar a l'app cada dos per tres no ha de gastar
 * el límit gratuït de Vercel (10.000 lectures al mes per a tota la família).
 */
export const ESPERA = 10 * 60 * 1000

/** Sincronitza en obrir l'app, en tornar-hi i quan torna la connexió. */
export function vigilaSincronitzacio(repositori: Repositori) {
  let ultima = 0
  function sincronitza() {
    // Mentre s'edita una recepta no es toca res: si el codi ja no valgués, es perdria el text.
    const editant = ['nova', 'edita'].includes(pantallaActual())
    if (editant || document.visibilityState !== 'visible') return
    ultima = Date.now()
    void repositori.sincronitza()
  }
  sincronitza()
  document.addEventListener('visibilitychange', () => {
    if (Date.now() - ultima >= ESPERA) sincronitza()
  })
  window.addEventListener('online', () => {
    // Si l'última ha fallat per falta de connexió, no cal esperar.
    if (repositori.situacio().avis || Date.now() - ultima >= ESPERA) sincronitza()
  })
}
