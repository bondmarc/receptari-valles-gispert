import type { FormulariAirfryer } from '../domini/formulari'
import { MEITATS, PROGRAMES, TEMPERATURES_AIRFRYER, textTemperatura } from '../domini/tipologia'

interface Props {
  numero: number
  valor: FormulariAirfryer
  /** Atributs que enllacen els minuts amb el missatge d'error del temps. */
  campTemps: React.InputHTMLAttributes<HTMLInputElement>
  missatgeTemps: React.ReactNode
  onCanvia: (canvis: Partial<FormulariAirfryer>) => void
}

/** Temperatura, temps, mitja cocció, programa i preescalfament d'un pas. Tots són opcionals. */
export function CampsAirfryer({ numero, valor, campTemps, missatgeTemps, onCanvia }: Props) {
  const del = `del pas ${numero}`
  return (
    <div role="group" aria-label={`Airfryer, pas ${numero}`} className="camps-ajustos">
      <label>
        Temperatura
        <select
          aria-label={`Temperatura ${del}`}
          value={valor.temperatura}
          onChange={(e) => onCanvia({ temperatura: e.target.value })}
        >
          <option value="">—</option>
          {TEMPERATURES_AIRFRYER.map((temperatura) => (
            <option key={temperatura} value={temperatura}>
              {textTemperatura(temperatura)}
            </option>
          ))}
        </select>
      </label>
      <div className="temps">
        <span>Temps</span>
        <div>
          <input
            {...campTemps}
            className="llarg"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            aria-label={`Minuts ${del}`}
            value={valor.minuts}
            onChange={(e) => onCanvia({ minuts: e.target.value })}
          />
          min
        </div>
      </div>
      <label>
        A mitja cocció
        <select
          aria-label={`A mitja cocció ${del}`}
          value={valor.meitat}
          onChange={(e) => onCanvia({ meitat: e.target.value })}
        >
          <option value="">—</option>
          {MEITATS.map(({ id, nom }) => (
            <option key={id} value={id}>
              {nom}
            </option>
          ))}
        </select>
      </label>
      <label>
        Programa
        <select
          aria-label={`Programa ${del}`}
          value={valor.programa}
          onChange={(e) => onCanvia({ programa: e.target.value })}
        >
          <option value="">—</option>
          {PROGRAMES.map(({ id, nom }) => (
            <option key={id} value={id}>
              {nom}
            </option>
          ))}
        </select>
      </label>
      <label className="casella">
        <input
          type="checkbox"
          aria-label={`Preescalfar ${del}`}
          checked={valor.preescalfar}
          onChange={(e) => onCanvia({ preescalfar: e.target.checked })}
        />
        Preescalfar
      </label>
      {missatgeTemps}
    </div>
  )
}
