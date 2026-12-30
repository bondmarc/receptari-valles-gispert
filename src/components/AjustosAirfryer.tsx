import type { AjustAirfryer } from '../dades/tipus'
import { MEITATS, nomDe, PROGRAMES, textTemperatura, textTemps } from '../domini/tipologia'

/** Ajustos d'un pas, en l'ordre en què es posen a l'aparell. */
export function AjustosAirfryer({ ajust }: { ajust: AjustAirfryer }) {
  const { preescalfar, programa, temperatura, minuts, meitat } = ajust
  return (
    <span className="ajustos">
      {preescalfar && <span>Preescalfar</span>}
      {programa && <span>{nomDe(PROGRAMES, programa)}</span>}
      {temperatura !== undefined && <span>{textTemperatura(temperatura)}</span>}
      {minuts !== undefined && <span>{textTemps(minuts * 60)}</span>}
      {meitat && <span>{nomDe(MEITATS, meitat)} a mitja cocció</span>}
    </span>
  )
}
