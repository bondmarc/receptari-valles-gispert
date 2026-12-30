import type { FormulariThermomix } from '../domini/formulari'
import { TEMPERATURES, textTemperatura, textVelocitat, VELOCITATS } from '../domini/tipologia'
import { IconaGirInvers } from './AjustosThermomix'

interface Props {
  numero: number
  valor: FormulariThermomix
  /** Atributs que enllacen els minuts amb el missatge d'error del temps. */
  campTemps: React.InputHTMLAttributes<HTMLInputElement>
  missatgeTemps: React.ReactNode
  onCanvia: (canvis: Partial<FormulariThermomix>) => void
}

/** Velocitat, temps, temperatura i gir invers d'un pas. Tots són opcionals. */
export function CampsThermomix({ numero, valor, campTemps, missatgeTemps, onCanvia }: Props) {
  const del = `del pas ${numero}`
  return (
    <div role="group" aria-label={`Thermomix, pas ${numero}`} className="camps-ajustos">
      <label>
        Velocitat
        <select
          aria-label={`Velocitat ${del}`}
          value={valor.velocitat}
          onChange={(e) => onCanvia({ velocitat: e.target.value })}
        >
          <option value="">—</option>
          {VELOCITATS.map((velocitat) => (
            <option key={velocitat} value={velocitat}>
              {textVelocitat(velocitat)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Temperatura
        <select
          aria-label={`Temperatura ${del}`}
          value={valor.temperatura}
          onChange={(e) => onCanvia({ temperatura: e.target.value })}
        >
          <option value="">—</option>
          {TEMPERATURES.map((temperatura) => (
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
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            aria-label={`Minuts ${del}`}
            value={valor.minuts}
            onChange={(e) => onCanvia({ minuts: e.target.value })}
          />
          min
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            aria-label={`Segons ${del}`}
            aria-invalid={campTemps['aria-invalid']}
            value={valor.segons}
            onChange={(e) => onCanvia({ segons: e.target.value })}
          />
          s
        </div>
      </div>
      <label className="casella">
        <input
          type="checkbox"
          aria-label={`Gir invers ${del}`}
          checked={valor.girInvers}
          onChange={(e) => onCanvia({ girInvers: e.target.checked })}
        />
        <IconaGirInvers />
        Gir invers
      </label>
      {missatgeTemps}
    </div>
  )
}
