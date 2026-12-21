import type { DadesRecepta, FotoPlat, Ingredient, Pas } from '../dades/tipus'
import { llegeixQuantitat, quantitatEditable } from './quantitats'

export const PERSONES_MIN = 1
export const PERSONES_MAX = 20
export const DIFICULTATS = [1, 2, 3, 4, 5]

/** Un ingredient mentre s'edita: la quantitat és el text tal com l'escriu l'usuari. */
export interface FilaIngredient {
  id: string
  nom: string
  quantitat: string
  unitatId: string
  senseQuantitat: boolean
}

export interface Formulari {
  titol: string
  categoriaId: string
  persones: number
  dificultat: number | null
  ingredients: FilaIngredient[]
  passos: Pas[]
  foto?: FotoPlat
}

/** Errors per camp. La clau és l'`id` del camp a la pantalla. */
export type Errors = Record<string, string>

export type Validacio = { dades: DadesRecepta; errors?: never } | { dades?: never; errors: Errors }

export function filaBuida(): FilaIngredient {
  return { id: crypto.randomUUID(), nom: '', quantitat: '', unitatId: '', senseQuantitat: false }
}

export function pasBuit(): Pas {
  return { id: crypto.randomUUID(), text: '' }
}

export function formulariBuit(): Formulari {
  return {
    titol: '',
    categoriaId: '',
    persones: 4,
    dificultat: null,
    ingredients: [filaBuida()],
    passos: [pasBuit()],
  }
}

export function formulariDeRecepta(recepta: DadesRecepta): Formulari {
  return {
    titol: recepta.titol,
    categoriaId: recepta.categoriaId,
    persones: recepta.persones,
    dificultat: recepta.dificultat,
    ingredients: recepta.ingredients.map(({ id, nom, quantitat, unitatId }) => ({
      id,
      nom,
      quantitat: quantitat === null ? '' : quantitatEditable(quantitat),
      unitatId: unitatId ?? '',
      senseQuantitat: quantitat === null,
    })),
    passos: recepta.passos,
    foto: recepta.foto,
  }
}

/**
 * Comprova el formulari i, si tot és correcte, retorna les dades a punt per desar. Les files
 * d'ingredient i els passos que s'han deixat del tot en blanc s'ignoren. Un pas pot tenir només foto.
 */
export function validaFormulari(formulari: Formulari): Validacio {
  const errors: Errors = {}
  const { categoriaId, persones, dificultat, foto } = formulari

  const titol = formulari.titol.trim()
  if (!titol) errors.titol = 'Escriu el títol de la recepta.'
  if (!categoriaId) errors.categoria = 'Tria una categoria.'
  if (!Number.isInteger(persones) || persones < PERSONES_MIN || persones > PERSONES_MAX)
    errors.persones = `Tria un nombre de persones de ${PERSONES_MIN} a ${PERSONES_MAX}.`
  if (dificultat === null || !DIFICULTATS.includes(dificultat))
    errors.dificultat = 'Tria la dificultat, de 1 a 5.'

  const ingredients: Ingredient[] = []
  for (const fila of formulari.ingredients) {
    const nom = fila.nom.trim()
    const textQuantitat = fila.senseQuantitat ? '' : fila.quantitat.trim()
    if (!nom && !textQuantitat) continue
    if (!nom) errors[`ingredient-nom-${fila.id}`] = "Escriu el nom de l'ingredient."

    const quantitat = llegeixQuantitat(textQuantitat)
    if (!fila.senseQuantitat && quantitat === null)
      errors[`ingredient-quantitat-${fila.id}`] = textQuantitat
        ? 'Ha de ser un número més gran que zero, per exemple 200 o 1,5.'
        : 'Escriu la quantitat o marca «Sense quantitat».'

    ingredients.push({
      id: fila.id,
      nom,
      quantitat,
      unitatId: quantitat === null ? null : fila.unitatId || null,
    })
  }

  const passos = formulari.passos
    .map(({ id, text, fotoId }) => ({ id, text: text.trim(), ...(fotoId && { fotoId }) }))
    .filter((pas) => pas.text || pas.fotoId)

  if (dificultat === null || Object.keys(errors).length > 0) return { errors }
  return {
    dades: {
      titol,
      categoriaId,
      persones,
      dificultat,
      ingredients,
      passos,
      ...(foto && { foto }),
    },
  }
}

/** Mou un element una posició amunt (-1) o avall (+1). Als extrems, deixa la llista igual. */
export function mou<T>(llista: T[], index: number, direccio: -1 | 1): T[] {
  const desti = index + direccio
  if (index < 0 || index >= llista.length || desti < 0 || desti >= llista.length) return llista
  const nova = [...llista]
  ;[nova[index], nova[desti]] = [nova[desti], nova[index]]
  return nova
}
