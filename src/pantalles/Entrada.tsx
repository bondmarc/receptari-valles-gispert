import { useCallback, useState } from 'react'
import type { LlegeixLocals } from '../dades/receptesLocals'
import type { Repositori } from '../dades/repositori'
import { missatgeDe } from '../domini/errors'
import { useCarrega, useSituacio } from '../useCarrega'

interface Props {
  repositori: Repositori
  llegeixLocals: LlegeixLocals
}

/** Primera pantalla de cada dispositiu: sense un codi vàlid no es veu cap recepta. */
export function Entrada({ repositori, llegeixLocals }: Props) {
  const { avis } = useSituacio(repositori)
  const [codi, setCodi] = useState('')
  const [entrant, setEntrant] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const locals = useCarrega(useCallback(() => llegeixLocals(), [llegeixLocals]))
  const nombreLocals = locals.estat === 'llest' ? locals.dades.receptes.length : 0
  const missatge = error ?? avis

  async function entra() {
    setEntrant(true)
    setError(null)
    try {
      await repositori.entra(codi)
    } catch (motiu) {
      setError(missatgeDe(motiu))
      setEntrant(false)
      document.getElementById('codi')?.focus()
    }
  }

  return (
    <form
      className="estret"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!entrant) void entra()
      }}
    >
      <h2>Entra al receptari</h2>
      <div className="camp">
        <label htmlFor="codi">El teu codi d'accés</label>
        <input
          id="codi"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={missatge ? true : undefined}
          aria-describedby={missatge ? 'codi-error' : 'codi-ajuda'}
          value={codi}
          onChange={(e) => {
            setCodi(e.target.value)
            setError(null)
          }}
        />
      </div>
      {missatge && (
        <p className="error-camp" id="codi-error" role="alert">
          {missatge}
        </p>
      )}
      <p className="detall" id="codi-ajuda">
        Te'l dona l'administrador del receptari. Només cal escriure'l una vegada en cada dispositiu.
      </p>
      {nombreLocals > 0 && (
        <p className="detall">
          {nombreLocals === 1
            ? "La recepta que ja tenies en aquest dispositiu no s'ha perdut: un cop dins, la podràs pujar"
            : `Les ${nombreLocals} receptes que ja tenies en aquest dispositiu no s'han perdut: un cop dins, les podràs pujar`}{' '}
          des d'«Opcions».
        </p>
      )}
      <div className="accions">
        <button type="submit" className="boto principal" disabled={entrant}>
          {entrant ? 'Entrant…' : 'Entra'}
        </button>
      </div>
    </form>
  )
}
