import type { AjustThermomix } from '../dades/tipus'
import { textTemperatura, textTemps, textVelocitat } from '../domini/tipologia'

/** Fletxa corbada cap a l'esquerra, com la del gir invers de la Thermomix. */
export function IconaGirInvers() {
  return (
    <svg className="gir-invers" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10h10a5 5 0 0 1 0 10H9M9 5l-5 5 5 5" />
    </svg>
  )
}

/** Ajustos d'un pas, en l'ordre de les receptes de Thermomix: temps, temperatura, gir i velocitat. */
export function AjustosThermomix({ ajust }: { ajust: AjustThermomix }) {
  const { segons, temperatura, girInvers, velocitat } = ajust
  return (
    <span className="ajustos">
      {segons !== undefined && <span>{textTemps(segons)}</span>}
      {temperatura !== undefined && <span>{textTemperatura(temperatura)}</span>}
      {girInvers && (
        <span role="img" aria-label="Gir invers" title="Gir invers">
          <IconaGirInvers />
        </span>
      )}
      {velocitat !== undefined && <span>Vel. {textVelocitat(velocitat).toLowerCase()}</span>}
    </span>
  )
}
