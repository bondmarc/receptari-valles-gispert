import { ErrorDades } from '../dades/repositori'

/** Text d'un error per ensenyar-lo a l'usuari. */
export function missatgeDe(motiu: unknown): string {
  if (motiu instanceof ErrorDades) return motiu.message
  console.error(motiu)
  return 'No ha funcionat per un error inesperat. No tanquis la pantalla i torna-ho a provar.'
}
