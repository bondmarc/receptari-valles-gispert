/*
 * Passos marcats com a fets mentre es cuina. Són només d'aquest dispositiu: no van al servidor ni
 * canvien la recepta. Es guarden perquè no es perdin si el mòbil tanca l'app a mitja recepta.
 */

/** Temps des de l'última marca fins que la recepta torna a sortir sense marcar. */
export const CADUCITAT = 24 * 60 * 60 * 1000

/** Per identificador de recepta. */
type Marques = Record<string, { passos: string[]; el: number }>

export function creaPassosFets(clau: string) {
  /** Si el navegador no deixa guardar res, les marques duren mentre l'app és oberta. */
  let memoria: Marques = {}

  function vigents(): Marques {
    let marques = memoria
    try {
      marques = JSON.parse(localStorage.getItem(clau) ?? 'null') ?? memoria
    } catch {
      // Es fan servir les de la memòria.
    }
    return Object.fromEntries(
      Object.entries(marques).filter(([, { el }]) => Date.now() - el < CADUCITAT),
    )
  }

  return {
    llegeix: (receptaId: string): string[] => vigents()[receptaId]?.passos ?? [],
    desa(receptaId: string, passos: string[]) {
      memoria = { ...vigents(), [receptaId]: { passos, el: Date.now() } }
      if (passos.length === 0) delete memoria[receptaId]
      try {
        localStorage.setItem(clau, JSON.stringify(memoria))
      } catch (error) {
        console.error(error)
      }
    },
    esborra() {
      memoria = {}
      try {
        localStorage.removeItem(clau)
      } catch (error) {
        console.error(error)
      }
    },
  }
}
