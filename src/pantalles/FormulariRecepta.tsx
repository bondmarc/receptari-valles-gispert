import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import { CampFoto } from '../components/CampFoto'
import { CampsAirfryer } from '../components/CampsAirfryer'
import { CampsThermomix } from '../components/CampsThermomix'
import type { ObteFoto } from '../components/Foto'
import type { FotosNoves } from '../dades/repositori'
import type { Categoria, DadesRecepta, Unitat } from '../dades/tipus'
import { missatgeDe } from '../domini/errors'
import {
  DIFICULTATS,
  filaBuida,
  mou,
  pasBuit,
  PERSONES_MAX,
  PERSONES_MIN,
  teAjustos,
  validaFormulari,
  type Errors,
  type FilaIngredient,
  type FilaPas,
  type Formulari,
} from '../domini/formulari'
import { MIDA_MINIATURA, MIDA_PLAT, redueix } from '../domini/imatges'
import { TIPOLOGIES } from '../domini/tipologia'
import { useAvisCanvis } from '../navegacio'

const PERSONES = Array.from(
  { length: PERSONES_MAX - PERSONES_MIN + 1 },
  (_, index) => PERSONES_MIN + index,
)

interface Props {
  inicial: Formulari
  categories: Categoria[]
  unitats: Unitat[]
  obteFoto: ObteFoto
  onDesa: (dades: DadesRecepta, fotosNoves: FotosNoves) => Promise<void>
  onCancela: () => void
}

export function FormulariRecepta({
  inicial,
  categories,
  unitats,
  obteFoto,
  onDesa,
  onCancela,
}: Props) {
  const [formulari, setFormulari] = useState(inicial)
  const [errorsEnDesar, setErrorsEnDesar] = useState<Errors>({})
  const [desant, setDesant] = useState(false)
  const [errorDesant, setErrorDesant] = useState<string | null>(null)

  // Les fotos noves només són a la memòria fins que es desa la recepta.
  const fotosNoves = useRef(new Map<string, Blob>())
  const [preparantFoto, setPreparantFoto] = useState(false)
  const obteFotoFormulari = useCallback<ObteFoto>(
    async (id) => fotosNoves.current.get(id) ?? obteFoto(id),
    [obteFoto],
  )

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

  /** Redueix la foto a les dues mides i la posa al formulari. */
  async function triaFotoPlat(fitxer: File) {
    setPreparantFoto(true)
    try {
      const [id, miniaturaId] = (await redueix(fitxer, [MIDA_PLAT, MIDA_MINIATURA])).map(
        (imatge) => {
          const idImatge = crypto.randomUUID()
          fotosNoves.current.set(idImatge, imatge)
          return idImatge
        },
      )
      canvia({ foto: { id, miniaturaId } })
    } finally {
      setPreparantFoto(false)
    }
  }

  const canviaPas = (id: string, canvis: Partial<FilaPas>) =>
    setFormulari((f) => ({
      ...f,
      passos: f.passos.map((pas) => (pas.id === id ? { ...pas, ...canvis } : pas)),
    }))

  /** Canvia els ajustos d'un pas. Els de l'altre aparell es conserven fins que es desa. */
  const canviaAjustos = <T extends 'thermomix' | 'airfryer'>(
    id: string,
    aparell: T,
    canvis: Partial<FilaPas[T]>,
  ) =>
    setFormulari((f) => ({
      ...f,
      passos: f.passos.map((pas) =>
        pas.id === id ? { ...pas, [aparell]: { ...pas[aparell], ...canvis } } : pas,
      ),
    }))

  const { tipologia } = formulari
  /** Aparells amb ajustos que no es desaran, perquè la recepta ara és d'un altre tipus. */
  const perduts = TIPOLOGIES.filter(
    ({ id }) => tipologia && id !== tipologia && formulari.passos.some((pas) => teAjustos(pas, id)),
  )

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
      await onDesa(dades, fotosNoves.current)
    } catch (motiu) {
      setErrorDesant(missatgeDe(motiu))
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
      <fieldset className="camp">
        <legend>Tipus de recepta</legend>
        <div className="opcions-radio tipologia">
          {TIPOLOGIES.map(({ id, nom }, index) => (
            <label key={id}>
              <input
                {...(index === 0 ? camp('tipologia') : {})}
                type="radio"
                name="tipologia"
                checked={formulari.tipologia === id}
                onChange={() => canvia({ tipologia: id })}
              />
              <span>{nom}</span>
            </label>
          ))}
        </div>
        {missatge('tipologia')}
        {perduts.length > 0 && (
          <p className="detall" role="status">
            En desar, es perdran els ajustos dels passos per a{' '}
            {perduts.map(({ nom }) => nom).join(' i ')}.
          </p>
        )}
      </fieldset>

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
          <div className="opcions-radio dificultat">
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
        <h3>Foto del plat (opcional)</h3>
        <CampFoto
          de="del plat"
          fotoId={formulari.foto?.id}
          obteFoto={obteFotoFormulari}
          onTria={triaFotoPlat}
          onTreu={() => canvia({ foto: undefined })}
        />
      </section>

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
                <div className="cos-pas">
                  <textarea
                    {...camp(`pas-${pas.id}`)}
                    rows={3}
                    placeholder="Què s'ha de fer en aquest pas?"
                    aria-label={`Pas ${numero}`}
                    value={pas.text}
                    onChange={(e) => canviaPas(pas.id, { text: e.target.value })}
                  />
                  {missatge(`pas-${pas.id}`)}
                  {tipologia === 'thermomix' && (
                    <CampsThermomix
                      numero={numero}
                      valor={pas.thermomix}
                      campTemps={camp(`pas-temps-${pas.id}`)}
                      missatgeTemps={missatge(`pas-temps-${pas.id}`)}
                      onCanvia={(canvis) => canviaAjustos(pas.id, 'thermomix', canvis)}
                    />
                  )}
                  {tipologia === 'airfryer' && (
                    <CampsAirfryer
                      numero={numero}
                      valor={pas.airfryer}
                      campTemps={camp(`pas-temps-${pas.id}`)}
                      missatgeTemps={missatge(`pas-temps-${pas.id}`)}
                      onCanvia={(canvis) => canviaAjustos(pas.id, 'airfryer', canvis)}
                    />
                  )}
                </div>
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
          <button type="submit" className="boto principal" disabled={desant || preparantFoto}>
            {desant ? 'Desant…' : 'Desa la recepta'}
          </button>
        </div>
      </div>
    </form>
  )
}
