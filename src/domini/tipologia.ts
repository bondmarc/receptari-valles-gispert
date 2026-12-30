import type { AjustAirfryer, AjustThermomix, DadesRecepta, Tipologia } from '../dades/tipus.js'

/*
 * Tipus de recepta segons l'aparell. Són fixos, a diferència de les categories: cada tipus pot
 * demanar dades diferents als passos. Ho fan servir l'app i el servidor.
 */

export const TIPOLOGIES: { id: Tipologia; nom: string }[] = [
  { id: 'normal', nom: 'Normal' },
  { id: 'thermomix', nom: 'Thermomix' },
  { id: 'airfryer', nom: 'Airfryer' },
]

/** Les receptes d'abans que hi hagués tipus són normals. */
export const tipologiaDe = ({ tipologia }: Pick<DadesRecepta, 'tipologia'>): Tipologia =>
  tipologia ?? 'normal'

export const nomTipologia = (tipologia: Tipologia): string =>
  TIPOLOGIES.find(({ id }) => id === tipologia)!.nom

export const VELOCITATS: NonNullable<AjustThermomix['velocitat']>[] = [
  'cullera',
  ...Array.from({ length: 10 }, (_, index) => index + 1),
]

/** 37 °C, de 40 a 120 °C de 5 en 5, i Varoma. */
export const TEMPERATURES: NonNullable<AjustThermomix['temperatura']>[] = [
  37,
  ...Array.from({ length: 17 }, (_, index) => 40 + index * 5),
  'varoma',
]

export const MINUTS_MAX = 99
export const SEGONS_MAX = MINUTS_MAX * 60 + 59

export const textVelocitat = (velocitat: NonNullable<AjustThermomix['velocitat']>) =>
  velocitat === 'cullera' ? 'Cullera' : String(velocitat)

export const textTemperatura = (temperatura: NonNullable<AjustThermomix['temperatura']>) =>
  temperatura === 'varoma' ? 'Varoma' : `${temperatura} °C`

/** De 40 a 240 °C de 5 en 5: cobreix els models que deshidraten i els que arriben més amunt. */
export const TEMPERATURES_AIRFRYER = Array.from({ length: 41 }, (_, index) => 40 + index * 5)

/** Un dia sencer: deshidratar pot durar moltes hores. */
export const MINUTS_AIRFRYER_MAX = 24 * 60

interface Opcio<T> {
  id: T
  nom: string
}

export const MEITATS: Opcio<NonNullable<AjustAirfryer['meitat']>>[] = [
  { id: 'sacsejar', nom: 'Sacsejar' },
  { id: 'girar', nom: 'Girar' },
]

export const PROGRAMES: Opcio<NonNullable<AjustAirfryer['programa']>>[] = [
  { id: 'aire', nom: 'Aire calent' },
  { id: 'grill', nom: 'Grill' },
  { id: 'forn', nom: 'Forn' },
  { id: 'rostir', nom: 'Rostir' },
  { id: 'escalfar', nom: 'Escalfar' },
  { id: 'deshidratar', nom: 'Deshidratar' },
]

export const nomDe = <T>(opcions: Opcio<T>[], id: T): string =>
  opcions.find((opcio) => opcio.id === id)!.nom

/** «5 min», «30 s» o «1 min 30 s». */
export function textTemps(total: number): string {
  const minuts = Math.floor(total / 60)
  const segons = total % 60
  return [minuts > 0 && `${minuts} min`, segons > 0 && `${segons} s`].filter(Boolean).join(' ')
}
