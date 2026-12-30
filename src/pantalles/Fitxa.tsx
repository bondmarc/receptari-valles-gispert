import { useCallback, useReducer, useState } from 'react'
import { AjustosAirfryer } from '../components/AjustosAirfryer'
import { AjustosThermomix } from '../components/AjustosThermomix'
import { Confirmacio } from '../components/Confirmacio'
import { EstatCarrega } from '../components/EstatCarrega'
import { Foto } from '../components/Foto'
import type { Repositori } from '../dades/repositori'
import { missatgeDe } from '../domini/errors'
import { PERSONES_MAX, PERSONES_MIN } from '../domini/formulari'
import { textQuantitat } from '../domini/quantitats'
import { recalcula } from '../domini/recalcul'
import { potEditar, potEsborrar } from '../domini/permisos'
import { nomTipologia, tipologiaDe } from '../domini/tipologia'
import { adreces, navega } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'
import { NoTrobada } from './NoTrobada'

export function Fitxa({ repositori, id }: { repositori: Repositori; id: string }) {
  const [confirmant, setConfirmant] = useState(false)
  const { jo, revisio } = useSituacio(repositori)
  const [error, setError] = useState<string | null>(null)
  const [esborrant, setEsborrant] = useState(false)
  /** Persones triades al selector; `null` són les de la recepta. No es desa. */
  const [triades, setTriades] = useState<number | null>(null)
  const [, repinta] = useReducer((n: number) => n + 1, 0)
  const carrega = useCarrega(
    useCallback(
      () =>
        Promise.all([
          repositori.obteRecepta(id),
          repositori.llistaCategories(),
          repositori.llistaUnitats(),
          repositori.llistaUsuaris(),
        ]),
      [repositori, id],
    ),
    revisio,
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const [recepta, categories, unitats, usuaris] = carrega.dades
  if (!recepta) return <NoTrobada />
  const autor = usuaris.find((usuari) => usuari.id === recepta.autorId)?.nom
  const tipologia = tipologiaDe(recepta)
  const persones = triades ?? recepta.persones
  const ingredients = recalcula(recepta.ingredients, recepta.persones, persones, unitats)

  // Es llegeixen cada vegada: així, si han caducat amb l'app oberta, desapareixen.
  const fets = repositori.passosFets(id)

  function desaFets(passos: string[]) {
    repositori.desaPassosFets(id, passos)
    repinta()
  }

  async function esborra() {
    setConfirmant(false)
    setError(null)
    setEsborrant(true)
    try {
      await repositori.esborraRecepta(id)
      navega(adreces.llista, { substitueix: true })
    } catch (motiu) {
      setError(missatgeDe(motiu))
      setEsborrant(false)
    }
  }

  return (
    <article className="fitxa">
      <a className="enrere" href={adreces.llista}>
        ← Totes les receptes
      </a>
      <span className="categoria">
        {tipologia !== 'normal' && <span className="tipologia">{nomTipologia(tipologia)}</span>}
        {categories.find((c) => c.id === recepta.categoriaId)?.nom ?? 'Sense categoria'}
      </span>
      <h2>{recepta.titol}</h2>
      <p className="detall">
        Per a {recepta.persones} {recepta.persones === 1 ? 'persona' : 'persones'} · Dificultat{' '}
        {recepta.dificultat} de 5{autor && ` · Creada per ${autor}`}
      </p>
      {recepta.foto && (
        <Foto
          id={recepta.foto.id}
          obteFoto={repositori.obteFoto}
          alt={`Foto del plat: ${recepta.titol}`}
          className="foto-plat"
        />
      )}
      <div className="cos-fitxa">
        <section>
          <h3>Ingredients</h3>
          {recepta.ingredients.length > 0 && (
            <div className="recalcul">
              <div role="group" aria-label="Persones" className="selector-persones">
                <button
                  type="button"
                  className="boto-icona"
                  aria-label="Una persona menys"
                  disabled={persones <= PERSONES_MIN}
                  onClick={() => setTriades(persones - 1)}
                >
                  −
                </button>
                <strong role="status">
                  {persones} {persones === 1 ? 'persona' : 'persones'}
                </strong>
                <button
                  type="button"
                  className="boto-icona"
                  aria-label="Una persona més"
                  disabled={persones >= PERSONES_MAX}
                  onClick={() => setTriades(persones + 1)}
                >
                  +
                </button>
              </div>
              {persones !== recepta.persones && (
                <>
                  <button type="button" className="boto" onClick={() => setTriades(null)}>
                    Torna a {recepta.persones}
                  </button>
                  <p className="detall">
                    Quantitats recalculades i arrodonides. Els passos no canvien: revisa-hi les
                    quantitats i els temps.
                  </p>
                </>
              )}
            </div>
          )}
          {recepta.ingredients.length === 0 ? (
            <p>Encara no hi ha ingredients.</p>
          ) : (
            <ul className="ingredients">
              {ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <span>{ingredient.nom}</span>
                  <span className="quantitat">{textQuantitat(ingredient, unitats)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h3>Passos</h3>
          {recepta.passos.length === 0 ? (
            <p>Encara no hi ha passos.</p>
          ) : (
            <>
              <ol className="passos">
                {recepta.passos.map((pas) => (
                  <li key={pas.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={fets.includes(pas.id)}
                        onChange={({ target }) =>
                          desaFets(
                            target.checked
                              ? [...fets, pas.id]
                              : fets.filter((fet) => fet !== pas.id),
                          )
                        }
                      />
                      <span>
                        {pas.text}
                        {pas.thermomix && <AjustosThermomix ajust={pas.thermomix} />}
                        {pas.airfryer && <AjustosAirfryer ajust={pas.airfryer} />}
                      </span>
                    </label>
                  </li>
                ))}
              </ol>
              {recepta.passos.some((pas) => fets.includes(pas.id)) && (
                <button type="button" className="boto desmarca" onClick={() => desaFets([])}>
                  Desmarca tots els passos
                </button>
              )}
            </>
          )}
        </section>
      </div>
      {error && (
        <p className="avis error" role="alert">
          {error}
        </p>
      )}
      <div className="accions">
        {potEsborrar(jo) && (
          <button
            type="button"
            className="boto perill-suau"
            disabled={esborrant}
            onClick={() => setConfirmant(true)}
          >
            {esborrant ? 'Esborrant…' : 'Esborra'}
          </button>
        )}
        {potEditar(jo, recepta) && (
          <button
            type="button"
            className="boto principal"
            disabled={esborrant}
            onClick={() => navega(adreces.edita(id), { substitueix: true })}
          >
            Edita
          </button>
        )}
      </div>
      {confirmant && (
        <Confirmacio
          titol="Vols esborrar la recepta?"
          text={`«${recepta.titol}» s'esborrarà per a tothom. Només es podrà recuperar si és en una còpia de seguretat.`}
          accio="Sí, esborra-la"
          cancela="No, conserva-la"
          onAccepta={esborra}
          onCancela={() => setConfirmant(false)}
        />
      )}
    </article>
  )
}
