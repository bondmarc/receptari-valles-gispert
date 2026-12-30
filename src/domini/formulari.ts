import type {
  AjustAirfryer,
  AjustThermomix,
  DadesRecepta,
  FotoPlat,
  Ingredient,
  Pas,
  Tipologia,
} from '../dades/tipus'
import { llegeixQuantitat, quantitatEditable } from './quantitats'
import {
  MEITATS,
  MINUTS_AIRFRYER_MAX,
  PROGRAMES,
  TEMPERATURES_AIRFRYER,
  MINUTS_MAX,
  TEMPERATURES,
  tipologiaDe,
  VELOCITATS,
} from './tipologia'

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

/** Els ajustos de Thermomix mentre s'editen. Buit vol dir que no s'indica. */
export interface FormulariThermomix {
  velocitat: string
  minuts: string
  segons: string
  temperatura: string
  girInvers: boolean
}

/** Els ajustos d'Airfryer mentre s'editen. Buit vol dir que no s'indica. */
export interface FormulariAirfryer {
  temperatura: string
  minuts: string
  meitat: string
  preescalfar: boolean
  programa: string
}

export interface FilaPas {
  id: string
  text: string
  thermomix: FormulariThermomix
  airfryer: FormulariAirfryer
}

export interface Formulari {
  tipologia: Tipologia | null
  titol: string
  categoriaId: string
  persones: number
  dificultat: number | null
  ingredients: FilaIngredient[]
  passos: FilaPas[]
  foto?: FotoPlat
}

/** Errors per camp. La clau és l'`id` del camp a la pantalla. */
export type Errors = Record<string, string>

export type Validacio = { dades: DadesRecepta; errors?: never } | { dades?: never; errors: Errors }

export function filaBuida(): FilaIngredient {
  return { id: crypto.randomUUID(), nom: '', quantitat: '', unitatId: '', senseQuantitat: false }
}

function formulariThermomix(ajust: AjustThermomix = {}): FormulariThermomix {
  const { velocitat, segons, temperatura, girInvers } = ajust
  return {
    velocitat: String(velocitat ?? ''),
    minuts: segons !== undefined && segons >= 60 ? String(Math.floor(segons / 60)) : '',
    segons: segons !== undefined && segons % 60 > 0 ? String(segons % 60) : '',
    temperatura: String(temperatura ?? ''),
    girInvers: girInvers ?? false,
  }
}

const formulariAirfryer = (ajust: AjustAirfryer = {}): FormulariAirfryer => ({
  temperatura: String(ajust.temperatura ?? ''),
  minuts: String(ajust.minuts ?? ''),
  meitat: ajust.meitat ?? '',
  preescalfar: ajust.preescalfar ?? false,
  programa: ajust.programa ?? '',
})

/** Cert si el pas porta algun ajust d'aquest tipus de recepta. */
export const teAjustos = (pas: FilaPas, tipologia: Tipologia | null): boolean =>
  (tipologia === 'thermomix' || tipologia === 'airfryer') &&
  Object.values(pas[tipologia]).some((valor) => (typeof valor === 'string' ? valor.trim() : valor))

export function pasBuit(): FilaPas {
  return {
    id: crypto.randomUUID(),
    text: '',
    thermomix: formulariThermomix(),
    airfryer: formulariAirfryer(),
  }
}

export function formulariBuit(): Formulari {
  return {
    tipologia: null,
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
    tipologia: tipologiaDe(recepta),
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
    passos: recepta.passos.map(({ id, text, thermomix, airfryer }) => ({
      id,
      text,
      thermomix: formulariThermomix(thermomix),
      airfryer: formulariAirfryer(airfryer),
    })),
    foto: recepta.foto,
  }
}

/** Temps en segons, 0 si no s'ha indicat, o `null` si no és correcte. */
function llegeixTemps({ minuts, segons }: FormulariThermomix): number | null {
  const [m, s] = [minuts, segons].map((text) => {
    const net = text.trim()
    return /^\d*$/.test(net) ? Number(net) : NaN
  })
  return m <= MINUTS_MAX && s <= 59 ? m * 60 + s : null
}

function llegeixThermomix(fila: FormulariThermomix, segons: number): AjustThermomix {
  const velocitat = VELOCITATS.find((valor) => String(valor) === fila.velocitat)
  const temperatura = TEMPERATURES.find((valor) => String(valor) === fila.temperatura)
  return {
    ...(velocitat !== undefined && { velocitat }),
    ...(segons > 0 && { segons }),
    ...(temperatura !== undefined && { temperatura }),
    ...(fila.girInvers && { girInvers: true as const }),
  }
}

/** Minuts, 0 si no s'han indicat, o `null` si no són correctes. */
function llegeixMinuts(text: string): number | null {
  const net = text.trim()
  return /^\d*$/.test(net) && Number(net) <= MINUTS_AIRFRYER_MAX ? Number(net) : null
}

function llegeixAirfryer(fila: FormulariAirfryer, minuts: number): AjustAirfryer {
  const temperatura = TEMPERATURES_AIRFRYER.find((valor) => String(valor) === fila.temperatura)
  const meitat = MEITATS.find(({ id }) => id === fila.meitat)?.id
  const programa = PROGRAMES.find(({ id }) => id === fila.programa)?.id
  return {
    ...(temperatura !== undefined && { temperatura }),
    ...(minuts > 0 && { minuts }),
    ...(meitat && { meitat }),
    ...(fila.preescalfar && { preescalfar: true as const }),
    ...(programa && { programa }),
  }
}

/**
 * Comprova el formulari i, si tot és correcte, retorna les dades a punt per desar. Les files
 * d'ingredient i els passos que s'han deixat del tot en blanc s'ignoren.
 */
export function validaFormulari(formulari: Formulari): Validacio {
  const errors: Errors = {}
  const { tipologia, categoriaId, persones, dificultat, foto } = formulari

  if (!tipologia) errors.tipologia = 'Tria el tipus de recepta.'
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

  const passos: Pas[] = []
  for (const fila of formulari.passos) {
    const { id } = fila
    const text = fila.text.trim()
    const ambAjustos = teAjustos(fila, tipologia)
    if (!text && !ambAjustos) continue
    if (!text) errors[`pas-${id}`] = "Escriu què s'ha de fer en aquest pas."
    if (!ambAjustos) {
      passos.push({ id, text })
      continue
    }
    if (tipologia === 'airfryer') {
      const minuts = llegeixMinuts(fila.airfryer.minuts)
      if (minuts === null)
        errors[`pas-temps-${id}`] = `Temps: minuts sencers, de 0 a ${MINUTS_AIRFRYER_MAX}.`
      const airfryer = llegeixAirfryer(fila.airfryer, minuts ?? 0)
      passos.push({ id, text, ...(Object.keys(airfryer).length > 0 && { airfryer }) })
      continue
    }
    const segons = llegeixTemps(fila.thermomix)
    if (segons === null)
      errors[`pas-temps-${id}`] = `Temps: minuts de 0 a ${MINUTS_MAX} i segons de 0 a 59.`
    const thermomix = llegeixThermomix(fila.thermomix, segons ?? 0)
    passos.push({ id, text, ...(Object.keys(thermomix).length > 0 && { thermomix }) })
  }

  if (!tipologia || dificultat === null || Object.keys(errors).length > 0) return { errors }
  return {
    dades: {
      tipologia,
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
