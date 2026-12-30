import type { DadesUsuari, Enviament, FotoEnviada, Posicio } from '../src/dades/protocol.js'
import { ROLS } from '../src/dades/protocol.js'
import type {
  AjustAirfryer,
  AjustThermomix,
  DadesRecepta,
  DadesUnitat,
} from '../src/dades/tipus.js'
import {
  MEITATS,
  MINUTS_AIRFRYER_MAX,
  PROGRAMES,
  TEMPERATURES_AIRFRYER,
  SEGONS_MAX,
  TEMPERATURES,
  TIPOLOGIES,
  VELOCITATS,
} from '../src/domini/tipologia.js'
import { ErrorPeticio } from './errors.js'

/*
 * El servidor no es refia del que rep: ho comprova i en fa una còpia neta, només amb els camps
 * coneguts i sempre en el mateix ordre (això permet comparar dues receptes com a text).
 */

type Objecte = Record<string, unknown>

function falla(que: string): never {
  throw new ErrorPeticio(400, `No s'ha desat: ${que} no és vàlid.`)
}

export function objecte(valor: unknown, que: string): Objecte {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) falla(que)
  return valor as Objecte
}

function text(valor: unknown, que: string, maxim: number, minim = 1): string {
  if (typeof valor !== 'string' || valor.length > maxim || valor.trim().length < minim) falla(que)
  return valor
}

/** Els identificadors formen part del nom dels fitxers: no poden portar punts ni barres. */
export function identificador(valor: unknown, que = "l'identificador"): string {
  if (typeof valor !== 'string' || !/^[\w-]{1,64}$/.test(valor)) falla(que)
  return valor
}

function enter(valor: unknown, que: string, minim: number, maxim: number): number {
  if (!Number.isInteger(valor) || (valor as number) < minim || (valor as number) > maxim) falla(que)
  return valor as number
}

function llista<T>(
  valor: unknown,
  que: string,
  maxim: number,
  llegeix: (element: unknown) => T,
): T[] {
  if (!Array.isArray(valor) || valor.length > maxim) falla(que)
  return valor.map(llegeix)
}

function quantitat(valor: unknown): number | null {
  if (valor === null) return null
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) falla('una quantitat')
  return valor
}

function opcio<T>(valor: unknown, que: string, opcions: T[]): T {
  const trobada = opcions.find((coneguda) => coneguda === valor)
  if (trobada === undefined) falla(que)
  return trobada
}

function ajustThermomix(valor: unknown): AjustThermomix {
  const { velocitat, segons, temperatura, girInvers } = objecte(valor, 'un ajust de Thermomix')
  return {
    ...(velocitat !== undefined && { velocitat: opcio(velocitat, 'una velocitat', VELOCITATS) }),
    ...(segons !== undefined && { segons: enter(segons, 'un temps', 1, SEGONS_MAX) }),
    ...(temperatura !== undefined && {
      temperatura: opcio(temperatura, 'una temperatura', TEMPERATURES),
    }),
    ...(girInvers === true && { girInvers }),
  }
}

const ids = <T>(opcions: { id: T }[]) => opcions.map(({ id }) => id)

function ajustAirfryer(valor: unknown): AjustAirfryer {
  const ajust = objecte(valor, "un ajust d'Airfryer")
  const { temperatura, minuts, meitat, preescalfar, programa } = ajust
  return {
    ...(temperatura !== undefined && {
      temperatura: opcio(temperatura, 'una temperatura', TEMPERATURES_AIRFRYER),
    }),
    ...(minuts !== undefined && { minuts: enter(minuts, 'un temps', 1, MINUTS_AIRFRYER_MAX) }),
    ...(meitat !== undefined && {
      meitat: opcio(meitat, "l'ajust de mitja cocció", ids(MEITATS)),
    }),
    ...(preescalfar === true && { preescalfar }),
    ...(programa !== undefined && { programa: opcio(programa, 'un programa', ids(PROGRAMES)) }),
  }
}

export function llegeixRecepta(valor: unknown): DadesRecepta {
  const dades = objecte(valor, 'la recepta')
  const foto = dades.foto === undefined ? undefined : objecte(dades.foto, 'la foto')
  const tipologia =
    dades.tipologia === undefined
      ? undefined
      : opcio(dades.tipologia, 'el tipus de recepta', ids(TIPOLOGIES))
  return {
    ...(tipologia && { tipologia }),
    titol: text(dades.titol, 'el títol', 120),
    categoriaId: identificador(dades.categoriaId, 'la categoria'),
    persones: enter(dades.persones, 'el nombre de persones', 1, 20),
    dificultat: enter(dades.dificultat, 'la dificultat', 1, 5),
    ingredients: llista(dades.ingredients, "la llista d'ingredients", 200, (element) => {
      const ingredient = objecte(element, 'un ingredient')
      return {
        id: identificador(ingredient.id),
        nom: text(ingredient.nom, "el nom d'un ingredient", 120),
        quantitat: quantitat(ingredient.quantitat),
        unitatId: ingredient.unitatId === null ? null : identificador(ingredient.unitatId),
      }
    }),
    passos: llista(dades.passos, 'la llista de passos', 200, (element) => {
      const pas = objecte(element, 'un pas')
      return {
        id: identificador(pas.id),
        text: text(pas.text, "el text d'un pas", 10_000),
        ...(tipologia === 'thermomix' &&
          pas.thermomix !== undefined && { thermomix: ajustThermomix(pas.thermomix) }),
        ...(tipologia === 'airfryer' &&
          pas.airfryer !== undefined && { airfryer: ajustAirfryer(pas.airfryer) }),
      }
    }),
    ...(foto && {
      foto: { id: identificador(foto.id), miniaturaId: identificador(foto.miniaturaId) },
    }),
  }
}

function data(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined
  const moment = Date.parse(valor)
  return moment <= Date.now() ? new Date(moment).toISOString() : undefined
}

export function llegeixEnviaments(valor: unknown): Enviament[] {
  return llista(valor, "l'enviament", 500, (element) => {
    const enviament = objecte(element, "l'enviament")
    const { versioBase, autorId } = enviament
    return {
      id: identificador(enviament.id),
      dades: llegeixRecepta(enviament.dades),
      versioBase: versioBase === null ? null : enter(versioBase, 'la versió', 0, 1e12),
      creadaEl: data(enviament.creadaEl),
      autorId: autorId === undefined ? undefined : identificador(autorId),
    }
  })
}

const esJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8

export function llegeixFotos(valor: unknown): Map<string, Uint8Array<ArrayBuffer>> {
  const fotos = llista(valor ?? [], 'les fotos', 1000, (element): FotoEnviada => {
    const foto = objecte(element, 'una foto')
    return { id: identificador(foto.id), base64: text(foto.base64, 'una foto', 4_500_000) }
  })
  return new Map(
    fotos.map(({ id, base64 }) => {
      const bytes = new Uint8Array(Buffer.from(base64, 'base64'))
      if (!esJpeg(bytes)) falla('una foto')
      return [id, bytes]
    }),
  )
}

export function llegeixPosicio(valor: unknown): Posicio {
  const { base, versio } = objecte(valor ?? {}, 'la petició')
  return typeof base === 'string' && Number.isInteger(versio)
    ? { base, versio: versio as number }
    : { base: null, versio: 0 }
}

/** Nom d'una categoria o d'una unitat. Que sigui buit o repetit ho comprova `domini/configuracio`. */
export function llegeixNoms(valor: unknown): DadesUnitat {
  const dades = objecte(valor, 'el nom')
  return {
    nom: text(dades.nom, 'el nom', 40, 0),
    plural: dades.plural === undefined ? undefined : text(dades.plural, 'el plural', 40, 0),
  }
}

export function llegeixDireccio(valor: unknown): -1 | 1 {
  if (valor !== 1 && valor !== -1) falla('el moviment')
  return valor
}

export function llegeixUsuari(valor: unknown): DadesUsuari {
  const dades = objecte(valor, "l'usuari")
  const rol = ROLS.find((conegut) => conegut === dades.rol)
  if (!rol) falla("el tipus d'usuari")
  if (typeof dades.nom !== 'string' || !dades.nom.trim())
    throw new ErrorPeticio(400, "Escriu el nom de l'usuari.")
  return { nom: text(dades.nom, 'el nom', 40).normalize('NFC').trim().replace(/\s+/g, ' '), rol }
}
