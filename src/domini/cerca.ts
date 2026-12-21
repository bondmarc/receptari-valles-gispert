import type { Recepta } from '../dades/tipus'

export interface Filtre {
  text: string
  /** Categories marcades. Buit vol dir totes. */
  categories: string[]
}

export const FILTRE_BUIT: Filtre = { text: '', categories: [] }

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
export function filtraReceptes(receptes: Recepta[], { text, categories }: Filtre): Recepta[] {
  const buscades = paraules(text)
  return receptes.filter((recepta) => {
    if (categories.length > 0 && !categories.includes(recepta.categoriaId)) return false
    const seves = [recepta.titol, ...recepta.ingredients.map((i) => i.nom)].flatMap(paraules)
    return buscades.every((buscada) => seves.some((paraula) => paraula.startsWith(buscada)))
  })
}
