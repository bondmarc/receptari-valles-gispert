import { useState, type KeyboardEvent } from 'react'
import { ErrorDades } from '../dades/repositori'
import type { Categoria, DadesRecepta, Unitat } from '../dades/tipus'
import {
  DIFICULTATS,
  filaBuida,
  mou,
  pasBuit,
  PERSONES_MAX,
  PERSONES_MIN,
  validaFormulari,
  type Errors,
  type FilaIngredient,
  type Formulari,
} from '../domini/formulari'
import { useAvisCanvis } from '../navegacio'

const PERSONES = Array.from(
  { length: PERSONES_MAX - PERSONES_MIN + 1 },
  (_, index) => PERSONES_MIN + index,
)

interface Props {
  inicial: Formulari
  categories: Categoria[]
  unitats: Unitat[]
  onDesa: (dades: DadesRecepta) => Promise<void>
  onCancela: () => void
}

export function FormulariRecepta({ inicial, categories, unitats, onDesa, onCancela }: Props) {
  const [formulari, setFormulari] = useState(inicial)
  const [errorsEnDesar, setErrorsEnDesar] = useState<Errors>({})
  const [desant, setDesant] = useState(false)
  const [errorDesant, setErrorDesant] = useState<string | null>(null)

  // Els errors surten en intentar desar i desapareixen a mesura que es corregeixen.
  const errorsActuals = validaFormulari(formulari).errors ?? {}
  const errors: Errors = Object.fromEntries(
    Object.entries(errorsActuals).filter(([id]) => id in errorsEnDesar),
  )

  useAvisCanvis(JSON.stringify(formulari) !== JSON.stringify(inicial))

  const canvia = (canvis: Partial<Formulari>) => setFormulari((f) => ({ ...f, ...canvis }))

  const canviaIngredient = (id: string, canvis: Partial<FilaIngredient>) =>
    setFormulari((f) => ({
      ...f,
      ingredients: f.ingredients.map((fila) => (fila.id === id ? { ...fila, ...canvis } : fila)),
    }))

  async function desa() {
    const { dades, errors: nousErrors } = validaFormulari(formulari)
    setErrorDesant(null)
    setErrorsEnDesar(nousErrors ?? {})
    if (nousErrors) {
      document.getElementById(Object.keys(nousErrors)[0])?.focus()
      return
    }
    setDesant(true)
    try {
      await onDesa(dades)
    } catch (motiu) {
      console.error(motiu)
      setErrorDesant(
        motiu instanceof ErrorDades
          ? motiu.message
          : "No s'ha pogut desar la recepta en aquest dispositiu. No tanquis la pantalla i torna-ho a provar.",
      )
      setDesant(false)
    }
  }

  /** La tecla Retorn no ha de desar la recepta a mitges d'escriure-la. */
  function evitaDesarAmbRetorn(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
  }

  /** Atributs que enllacen un camp amb el seu missatge d'error. */
  const camp = (id: string) => ({
    id,
    'aria-invalid': errors[id] ? true : undefined,
    'aria-describedby': errors[id] ? `${id}-error` : undefined,
  })
  const missatge = (id: string) =>
    errors[id] && (
      <p className="error-camp" id={`${id}-error`}>
        {errors[id]}
      </p>
    )

  return (
    <form
      className="formulari"
      noValidate
      onKeyDown={evitaDesarAmbRetorn}
      onSubmit={(e) => {
        e.preventDefault()
        void desa()
      }}
    >
      <div className="camp">
        <label htmlFor="titol">Títol</label>
        <input
          {...camp('titol')}
          type="text"
          autoComplete="off"
          maxLength={120}
          value={formulari.titol}
          onChange={(e) => canvia({ titol: e.target.value })}
        />
        {missatge('titol')}
      </div>

      <div className="fila-camps">
        <div className="camp">
          <label htmlFor="categoria">Categoria</label>
          <select
            {...camp('categoria')}
            value={formulari.categoriaId}
            onChange={(e) => canvia({ categoriaId: e.target.value })}
          >
            <option value="">Tria una categoria</option>
            {categories.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nom}
              </option>
            ))}
          </select>
          {missatge('categoria')}
        </div>

        <div className="camp">
          <label htmlFor="persones">Persones</label>
          <select
            {...camp('persones')}
            value={formulari.persones}
            onChange={(e) => canvia({ persones: Number(e.target.value) })}
          >
            {PERSONES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          {missatge('persones')}
        </div>

        <fieldset className="camp">
          <legend>Dificultat (1 fàcil, 5 difícil)</legend>
          <div className="dificultat">
            {DIFICULTATS.map((n, index) => (
              <label key={n}>
                <input
                  {...(index === 0 ? camp('dificultat') : {})}
                  type="radio"
                  name="dificultat"
                  checked={formulari.dificultat === n}
                  onChange={() => canvia({ dificultat: n })}
                />
                <span>{n}</span>
              </label>
            ))}
          </div>
          {missatge('dificultat')}
        </fieldset>
      </div>

      <section>
        <h3>Ingredients</h3>
        <ul className="files">
          {formulari.ingredients.map((fila, index) => {
            const idNom = `ingredient-nom-${fila.id}`
            const idQuantitat = `ingredient-quantitat-${fila.id}`
            const numero = index + 1
            return (
              <li key={fila.id} className="fila-ingredient">
                <div className="nom">
                  <input
                    {...camp(idNom)}
                    type="text"
                    autoComplete="off"
                    maxLength={120}
                    placeholder="Ingredient"
                    aria-label={`Ingredient ${numero}`}
                    value={fila.nom}
                    onChange={(e) => canviaIngredient(fila.id, { nom: e.target.value })}
                  />
                  {missatge(idNom)}
                </div>
                <div className="quantitat">
                  <input
                    {...camp(idQuantitat)}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={10}
                    placeholder="Quantitat"
                    aria-label={`Quantitat de l'ingredient ${numero}`}
                    disabled={fila.senseQuantitat}
                    value={fila.senseQuantitat ? '' : fila.quantitat}
                    onChange={(e) => canviaIngredient(fila.id, { quantitat: e.target.value })}
                  />
                </div>
                <select
                  className="unitat"
                  aria-label={`Unitat de l'ingredient ${numero}`}
                  disabled={fila.senseQuantitat}
                  value={fila.senseQuantitat ? '' : fila.unitatId}
                  onChange={(e) => canviaIngredient(fila.id, { unitatId: e.target.value })}
                >
                  <option value="">Sense unitat</option>
                  {unitats.map((unitat) => (
                    <option key={unitat.id} value={unitat.id}>
                      {unitat.nom}
                    </option>
                  ))}
                </select>
                <label className="sense-quantitat">
                  <input
                    type="checkbox"
                    aria-label={`Sense quantitat, ingredient ${numero}`}
                    checked={fila.senseQuantitat}
                    onChange={(e) =>
                      canviaIngredient(fila.id, { senseQuantitat: e.target.checked })
                    }
                  />
                  Sense quantitat
                </label>
                <button
                  type="button"
                  className="boto-icona treu"
                  aria-label={`Treu l'ingredient ${numero}`}
                  onClick={() =>
                    setFormulari((f) => ({
                      ...f,
                      ingredients: f.ingredients.filter((altra) => altra.id !== fila.id),
                    }))
                  }
                >
                  ✕
                </button>
                {errors[idQuantitat] && <div className="error-fila">{missatge(idQuantitat)}</div>}
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          className="boto"
          onClick={() =>
            setFormulari((f) => ({ ...f, ingredients: [...f.ingredients, filaBuida()] }))
          }
        >
          + Afegeix un ingredient
        </button>
      </section>

      <section>
        <h3>Passos</h3>
        <ol className="files">
          {formulari.passos.map((pas, index) => {
            const numero = index + 1
            return (
              <li key={pas.id} className="fila-pas">
                <span className="numero" aria-hidden="true">
                  {numero}
                </span>
                <textarea
                  rows={3}
                  placeholder="Què s'ha de fer en aquest pas?"
                  aria-label={`Pas ${numero}`}
                  value={pas.text}
                  onChange={(e) => {
                    const text = e.target.value
                    setFormulari((f) => ({
                      ...f,
                      passos: f.passos.map((p) => (p.id === pas.id ? { ...p, text } : p)),
                    }))
                  }}
                />
                <div className="botons-pas">
                  <button
                    type="button"
                    className="boto-icona"
                    aria-label={`Puja el pas ${numero}`}
                    disabled={index === 0}
                    onClick={() =>
                      setFormulari((f) => ({ ...f, passos: mou(f.passos, index, -1) }))
                    }
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    className="boto-icona"
                    aria-label={`Baixa el pas ${numero}`}
                    disabled={index === formulari.passos.length - 1}
                    onClick={() => setFormulari((f) => ({ ...f, passos: mou(f.passos, index, 1) }))}
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    className="boto-icona treu"
                    aria-label={`Treu el pas ${numero}`}
                    onClick={() =>
                      setFormulari((f) => ({
                        ...f,
                        passos: f.passos.filter((p) => p.id !== pas.id),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
        <button
          type="button"
          className="boto"
          onClick={() => setFormulari((f) => ({ ...f, passos: [...f.passos, pasBuit()] }))}
        >
          + Afegeix un pas
        </button>
      </section>

      <div className="peu-formulari">
        {Object.keys(errors).length > 0 && (
          <p className="error-camp" role="alert">
            No s'ha desat: revisa els camps marcats en vermell.
          </p>
        )}
        {errorDesant && (
          <p className="error-camp" role="alert">
            {errorDesant}
          </p>
        )}
        <div className="accions">
          <button type="button" className="boto" onClick={onCancela}>
            Cancel·la
          </button>
          <button type="submit" className="boto principal" disabled={desant}>
            {desant ? 'Desant…' : 'Desa la recepta'}
          </button>
        </div>
      </div>
    </form>
  )
}
