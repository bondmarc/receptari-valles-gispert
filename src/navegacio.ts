import { useEffect, useSyncExternalStore } from 'react'

/*
 * Navegació entre pantalles amb la part «#/...» de l'adreça. Així funciona el botó «enrere» del
 * mòbil sense cap llibreria. Si hi ha un formulari amb canvis sense desar, la navegació queda
 * pendent fins que l'usuari confirma que els vol perdre.
 */

export type Ruta =
  | { pantalla: 'llista' }
  | { pantalla: 'nova' }
  | { pantalla: 'configuracio' }
  | { pantalla: 'fitxa'; id: string }
  | { pantalla: 'edita'; id: string }

export const adreces = {
  llista: '#/',
  nova: '#/nova',
  configuracio: '#/configuracio',
  fitxa: (id: string) => `#/recepta/${id}`,
  edita: (id: string) => `#/recepta/${id}/edita`,
}

export function llegeixRuta(hash: string): Ruta {
  if (hash === adreces.nova) return { pantalla: 'nova' }
  if (hash === adreces.configuracio) return { pantalla: 'configuracio' }
  const trobada = /^#\/recepta\/([^/]+)(\/edita)?$/.exec(hash)
  if (trobada) return { pantalla: trobada[2] ? 'edita' : 'fitxa', id: trobada[1] }
  return { pantalla: 'llista' }
}

interface Estat {
  hash: string
  /** Adreça on es volia anar quan hi havia canvis sense desar. */
  pendent: string | null
}

let estat: Estat = { hash: window.location.hash, pendent: null }
let canvisSenseDesar = false
const subscrits = new Set<() => void>()

function publica(nou: Estat) {
  estat = nou
  subscrits.forEach((avisa) => avisa())
}

window.addEventListener('hashchange', () => {
  const hash = window.location.hash
  if (hash === estat.hash) return
  if (canvisSenseDesar) {
    // Tornem a l'adreça del formulari i preguntem.
    window.history.pushState(null, '', estat.hash || adreces.llista)
    publica({ ...estat, pendent: hash })
  } else {
    publica({ hash, pendent: null })
  }
})

interface OpcionsNavega {
  /** No deixa la pantalla actual a l'historial del botó «enrere». */
  substitueix?: boolean
  /** Navega encara que hi hagi canvis sense desar. */
  descartaCanvis?: boolean
}

export function navega(hash: string, { substitueix, descartaCanvis }: OpcionsNavega = {}) {
  if (canvisSenseDesar && !descartaCanvis) {
    publica({ ...estat, pendent: hash })
    return
  }
  canvisSenseDesar = false
  if (substitueix) window.location.replace(hash)
  else window.location.hash = hash
  publica({ hash, pendent: null })
}

export function cancelaNavegacio() {
  publica({ ...estat, pendent: null })
}

export const pantallaActual = () => llegeixRuta(estat.hash).pantalla

export function alCanviarPantalla(avisa: () => void) {
  subscrits.add(avisa)
}

export function useNavegacio(): Estat {
  return useSyncExternalStore(
    (avisa) => {
      subscrits.add(avisa)
      return () => subscrits.delete(avisa)
    },
    () => estat,
  )
}

/** Mentre `actiu` sigui cert, demana confirmació abans de sortir de la pantalla o tancar l'app. */
export function useAvisCanvis(actiu: boolean) {
  useEffect(() => {
    if (!actiu) return
    canvisSenseDesar = true
    const avisa = (esdeveniment: BeforeUnloadEvent) => esdeveniment.preventDefault()
    window.addEventListener('beforeunload', avisa)
    return () => {
      canvisSenseDesar = false
      window.removeEventListener('beforeunload', avisa)
    }
  }, [actiu])
}
