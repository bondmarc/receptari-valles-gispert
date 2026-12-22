import { useState } from 'react'
import type { Repositori } from '../dades/repositori'
import type { Recepta } from '../dades/tipus'
import { missatgeDe } from '../domini/errors'
import { importaReceptes, type Importacio } from '../domini/importa'

export interface Candidata {
  recepta: Recepta
  /** Explicació que surt sota el títol. */
  nota?: string
  /** Si surt marcada d'entrada. */
  marcada: boolean
}

interface Props {
  repositori: Repositori
  importacio: Importacio
  candidates: Candidata[]
  /** Text del botó, segons quantes n'hi ha de marcades. */
  accio: (nombre: number) => string
  onFet: (missatge: string) => void
}

/** Llista per marcar receptes i desar-les al receptari compartit. */
export function TriaReceptes({ repositori, importacio, candidates, accio, onFet }: Props) {
  const [marcades, setMarcades] = useState(
    () => new Set(candidates.filter((c) => c.marcada).map((c) => c.recepta.id)),
  )
  const [progres, setProgres] = useState<{ fetes: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Després d'un error a mitges, les que ja s'han desat han sortit de la llista.
  const triades = candidates.map((c) => c.recepta).filter(({ id }) => marcades.has(id))
  const desant = progres !== null
  const totes = triades.length === candidates.length

  const canvia = (id: string) =>
    setMarcades((abans) => {
      const noves = new Set(abans)
      if (!noves.delete(id)) noves.add(id)
      return noves
    })

  async function desa() {
    setError(null)
    const total = triades.length
    setProgres({ fetes: 0, total })
    let desades = 0
    try {
      const { senseFoto } = await importaReceptes(repositori, importacio, triades, (nombre) => {
        desades = nombre
        setProgres({ fetes: nombre, total })
      })
      onFet(
        (desades === 1 ? 'Fet: 1 recepta desada.' : `Fet: ${desades} receptes desades.`) +
          (senseFoto > 0 ? ` ${senseFoto} sense foto, perquè no s'ha pogut llegir.` : ''),
      )
    } catch (motiu) {
      setError(
        (desades > 0 ? `S'han desat ${desades} de ${total} receptes. ` : '') + missatgeDe(motiu),
      )
    }
    setProgres(null)
  }

  return (
    <div className="tria-receptes">
      <button
        type="button"
        className="boto"
        disabled={desant}
        onClick={() =>
          setMarcades(new Set(totes ? [] : candidates.map((candidata) => candidata.recepta.id)))
        }
      >
        {totes ? 'Desmarca-les totes' : 'Marca-les totes'}
      </button>
      <ul>
        {candidates.map(({ recepta, nota }) => (
          <li key={recepta.id}>
            <label>
              <input
                type="checkbox"
                checked={marcades.has(recepta.id)}
                disabled={desant}
                onChange={() => canvia(recepta.id)}
              />
              <span>
                <strong>{recepta.titol}</strong>
                {nota && <span className="detall">{nota}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && (
        <p className="error-camp" role="alert">
          {error}
        </p>
      )}
      <div className="accions">
        <button
          type="button"
          className="boto principal"
          disabled={desant || triades.length === 0}
          onClick={() => void desa()}
        >
          {desant ? `Desant… ${progres.fetes} de ${progres.total}` : accio(triades.length)}
        </button>
      </div>
    </div>
  )
}
