import type { Ingredient, Unitat } from '../dades/tipus'

/** Múltiple de `pas` més proper. Neteja abans els decimals espuris: 12,4999999999 són 12,5. */
function alMultiple(valor: number, pas: number): number {
  return Math.round(Number((valor / pas).toFixed(6))) * pas
}

/** De mitja en mitja, i mai zero: un ingredient que hi és no pot desaparèixer. */
function aMitges(valor: number): number {
  return Math.max(alMultiple(valor, 0.5), 0.5)
}

/** Grams o ml: de 10 en 10 a partir de 100, de 5 en 5 a partir de 20, d'1 en 1 a partir de 5 i de mig en mig per sota. */
function aGramsFacils(valor: number): number {
  if (valor >= 100) return alMultiple(valor, 10)
  if (valor >= 20) return alMultiple(valor, 5)
  if (valor >= 5) return alMultiple(valor, 1)
  return aMitges(valor)
}

/**
 * Ingredients per a `persones`, a partir de la recepta escrita per a `personesOriginals`. No
 * modifica els originals. Amb les mateixes persones, es queden tal com es van escriure.
 */
export function recalcula(
  ingredients: Ingredient[],
  personesOriginals: number,
  persones: number,
  unitats: Unitat[],
): Ingredient[] {
  if (persones === personesOriginals) return ingredients
  return ingredients.map((ingredient) => {
    if (ingredient.quantitat === null) return ingredient
    const quantitat = (ingredient.quantitat * persones) / personesOriginals
    const conversio = unitats.find((u) => u.id === ingredient.unitatId)?.conversio
    if (!conversio) return { ...ingredient, quantitat: aMitges(quantitat) }

    const base = aGramsFacils(quantitat * conversio.factor)
    // La unitat més gran que hi cap sencera; si no n'hi ha cap, la més petita de la família.
    const familia = unitats
      .flatMap(({ id, conversio: c }) =>
        c?.familia === conversio.familia ? [{ id, factor: c.factor }] : [],
      )
      .sort((a, b) => b.factor - a.factor)
    const tria = familia.find(({ factor }) => base >= factor) ?? familia[familia.length - 1]
    return { ...ingredient, quantitat: base / tria.factor, unitatId: tria.id }
  })
}
