import type { Ingredient, Unitat } from '../dades/tipus'

const MILERS = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/
const DECIMAL = /^\d+([.,]\d+)?$/

/**
 * Llegeix una quantitat escrita a mà. Accepta coma o punt decimal («1,5» i «1.5») i el punt de
 * milers («1.500» són mil cinc-cents). Retorna `null` si no és un número més gran que zero.
 */
export function llegeixQuantitat(text: string): number | null {
  const net = text.trim()
  let valor: number
  if (MILERS.test(net)) valor = Number(net.replaceAll('.', '').replace(',', '.'))
  else if (DECIMAL.test(net)) valor = Number(net.replace(',', '.'))
  else return null
  const arrodonit = Math.round(valor * 1000) / 1000
  return arrodonit > 0 ? arrodonit : null
}

/** Text per a la casella del formulari: coma decimal i sense punt de milers. */
export function quantitatEditable(quantitat: number): string {
  return String(quantitat).replace('.', ',')
}

const format = new Intl.NumberFormat('ca-ES', { maximumFractionDigits: 3, useGrouping: 'always' })

/** «200 g», «2 cullerades», «3»; o text buit si l'ingredient no porta quantitat. */
export function textQuantitat(ingredient: Ingredient, unitats: Unitat[]): string {
  if (ingredient.quantitat === null) return ''
  const numero = format.format(ingredient.quantitat)
  const unitat = unitats.find((u) => u.id === ingredient.unitatId)
  if (!unitat) return numero
  return `${numero} ${ingredient.quantitat > 1 ? (unitat.plural ?? unitat.nom) : unitat.nom}`
}
