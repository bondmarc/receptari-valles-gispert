import type { Recepta, Tipologia } from '../dades/tipus'
import { tipologiaDe } from './tipologia'

export interface Filtre {
  text: string
  /** Tipus de recepta marcats. Buit vol dir tots. */
  tipologies: Tipologia[]
  /** Categories marcades. Buit vol dir totes. */
  categories: string[]
}

export const FILTRE_BUIT: Filtre = { text: '', tipologies: [], categories: [] }

/** Paraules en minúscules i sense accents. «Col·liflor» és «colliflor»; «d'oli», «d» i «oli». */
function paraules(text: string): string[] {
  return (
    text
      .toLocaleLowerCase('ca')
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/l[·•.]l/g, 'll')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
}

/**
 * Receptes que compleixen el filtre, en el mateix ordre. Cada paraula escrita ha de ser el
 * començament d'alguna paraula del títol o dels ingredients: «all» troba «alls» però no «bacallà».
 */
export function filtraReceptes(
  receptes: Recepta[],
  { text, tipologies, categories }: Filtre,
): Recepta[] {
  const buscades = paraules(text)
  return receptes.filter((recepta) => {
    if (tipologies.length > 0 && !tipologies.includes(tipologiaDe(recepta))) return false
    if (categories.length > 0 && !categories.includes(recepta.categoriaId)) return false
    const seves = [recepta.titol, ...recepta.ingredients.map((i) => i.nom)].flatMap(paraules)
    return buscades.every((buscada) => seves.some((paraula) => paraula.startsWith(buscada)))
  })
}
