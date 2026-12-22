import type { Categoria, DadesCategoria, DadesUnitat, Recepta, Unitat } from '../dades/tipus.js'

/** Resultat de comprovar un nom: les dades netes, o el missatge per a l'usuari. */
export type Comprovacio<T> = { dades: T; error?: never } | { dades?: never; error: string }

const neteja = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ')
/** Per comparar noms sense distingir majúscules de minúscules. */
export const clau = (text: string) => neteja(text).toLocaleLowerCase('ca')

/** `altres` són les categories amb què es compara, sense la que s'està canviant. */
export function comprovaCategoria(
  { nom: text }: DadesCategoria,
  altres: Categoria[],
): Comprovacio<DadesCategoria> {
  const nom = neteja(text)
  if (!nom) return { error: 'Escriu el nom de la categoria.' }
  const repetida = altres.find((altra) => clau(altra.nom) === clau(nom))
  if (repetida) return { error: `Ja hi ha la categoria «${repetida.nom}».` }
  return { dades: { nom } }
}

/** `altres` són les unitats amb què es compara, sense la que s'està canviant. */
export function comprovaUnitat(
  { nom: textNom, plural: textPlural }: DadesUnitat,
  altres: Unitat[],
): Comprovacio<DadesUnitat> {
  const nom = neteja(textNom)
  const plural = neteja(textPlural ?? '')
  if (!nom) return { error: 'Escriu el nom de la unitat.' }
  const noms = [clau(nom), clau(plural)].filter(Boolean)
  const repetida = altres.find((altra) =>
    [altra.nom, altra.plural ?? ''].some((text) => noms.includes(clau(text))),
  )
  if (repetida) return { error: `Ja hi ha la unitat «${repetida.nom}».` }
  return { dades: plural && plural !== nom ? { nom, plural } : { nom } }
}

export function receptesAmbCategoria(receptes: Recepta[], id: string): number {
  return receptes.filter((recepta) => recepta.categoriaId === id).length
}

/** Compta receptes, no ingredients: una recepta que fa servir la unitat dos cops compta com a una. */
export function receptesAmbUnitat(receptes: Recepta[], id: string): number {
  return receptes.filter((recepta) => recepta.ingredients.some((i) => i.unitatId === id)).length
}

export function textEnUs(nombre: number): string {
  return nombre === 1
    ? 'No es pot esborrar: la fa servir 1 recepta.'
    : `No es pot esborrar: la fan servir ${nombre} receptes.`
}
