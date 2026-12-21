import { useCallback, useId, useState } from 'react'
import { Confirmacio } from '../components/Confirmacio'
import { EstatCarrega } from '../components/EstatCarrega'
import { ErrorDades, type Repositori } from '../dades/repositori'
import type { DadesUnitat, Unitat } from '../dades/tipus'
import { receptesAmbCategoria, receptesAmbUnitat, textEnUs } from '../domini/configuracio'
import { adreces } from '../navegacio'
import { useCarrega } from '../useCarrega'

/** Pantalla per configurar les categories i les unitats. A la fase 5, només per a l'administrador. */
export function Configuracio({ repositori }: { repositori: Repositori }) {
  const carrega = useCarrega(
    useCallback(
      () =>
        Promise.all([
          repositori.llistaReceptes(),
          repositori.llistaCategories(),
          repositori.llistaUnitats(),
        ]),
      [repositori],
    ),
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const [receptes, categories, unitats] = carrega.dades

  return (
    <>
      <a className="enrere" href={adreces.llista}>
        ← Totes les receptes
      </a>
      <h2>Configuració</h2>
      <div className="configuracio">
        <Seccio
          titol="Categories"
          tipus="categoria"
          explicacio="Es veuran en aquest ordre quan triïs la categoria d'una recepta."
          elements={categories.map((categoria) => ({
            ...categoria,
            enUs: receptesAmbCategoria(receptes, categoria.id),
          }))}
          onCanvi={carrega.recarrega}
          onAfegeix={(dades) => repositori.creaCategoria(dades)}
          onActualitza={(id, dades) => repositori.actualitzaCategoria(id, dades)}
          onEsborra={(id) => repositori.esborraCategoria(id)}
          onMou={(id, direccio) => repositori.mouCategoria(id, direccio)}
        />
        <Seccio
          titol="Unitats"
          tipus="unitat"
          explicacio="Les unitats que afegeixis no es convertiran mai en unes altres."
          elements={unitats.map((unitat) => ({
            ...unitat,
            enUs: receptesAmbUnitat(receptes, unitat.id),
            parella: parella(unitat, unitats),
          }))}
          onCanvi={carrega.recarrega}
          onAfegeix={(dades) => repositori.creaUnitat(dades)}
          onActualitza={(id, dades) => repositori.actualitzaUnitat(id, dades)}
          onEsborra={(id) => repositori.esborraUnitat(id)}
        />
      </div>
    </>
  )
}

/** Nom de la unitat amb què es converteix (g amb kg, ml amb L), si n'hi ha. */
function parella(unitat: Unitat, unitats: Unitat[]): string | undefined {
  const familia = unitat.conversio?.familia
  if (!familia) return undefined
  return unitats.find((u) => u.id !== unitat.id && u.conversio?.familia === familia)?.nom
}

/** Una categoria o una unitat, amb el que cal saber-ne per pintar la fila. */
interface Element extends DadesUnitat {
  id: string
  /** Quantes receptes el fan servir. */
  enUs: number
  parella?: string
}

interface PropsSeccio {
  titol: string
  tipus: 'categoria' | 'unitat'
  explicacio: string
  elements: Element[]
  /** S'avisa després de cada canvi, i també si falla, per tornar a llegir les dades. */
  onCanvi: () => void
  onAfegeix: (dades: DadesUnitat) => Promise<void>
  onActualitza: (id: string, dades: DadesUnitat) => Promise<void>
  onEsborra: (id: string) => Promise<void>
  onMou?: (id: string, direccio: -1 | 1) => Promise<void>
}

function missatgeDe(motiu: unknown): string {
  if (motiu instanceof ErrorDades) return motiu.message
  console.error(motiu)
  return "No s'ha pogut desar el canvi en aquest dispositiu. Torna-ho a provar."
}

function Seccio(props: PropsSeccio) {
  const { titol, tipus, explicacio, elements, onCanvi, onAfegeix, onActualitza, onMou } = props
  const [editant, setEditant] = useState<string | null>(null)
  const [esborrant, setEsborrant] = useState<Element | null>(null)
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  async function executa(id: string, operacio: () => Promise<void>) {
    setError(null)
    try {
      await operacio()
    } catch (motiu) {
      setError({ id, text: missatgeDe(motiu) })
    }
    onCanvi()
  }

  function demanaEsborrar(element: Element) {
    if (element.enUs > 0) {
      setError({ id: element.id, text: textEnUs(element.enUs) })
    } else {
      setError(null)
      setEsborrant(element)
    }
  }

  return (
    <section>
      <h3>{titol}</h3>
      <p className="detall">{explicacio}</p>
      <ul className="elements" aria-label={titol}>
        {elements.map((element, index) => (
          <li key={element.id}>
            {editant === element.id ? (
              <FormulariElement
                tipus={tipus}
                inicial={element}
                accio="Desa"
                nota={
                  element.parella &&
                  "Aquí només canvies com s'escriu. Si vols una unitat diferent, afegeix-ne una de nova."
                }
                onDesa={async (dades) => {
                  await onActualitza(element.id, dades)
                  setEditant(null)
                  onCanvi()
                }}
                onCancela={() => setEditant(null)}
              />
            ) : (
              <div className="element">
                <span className="nom">
                  {element.nom}
                  {element.plural && ` / ${element.plural}`}
                  <span className="detall">
                    {element.enUs} {element.enUs === 1 ? 'recepta' : 'receptes'}
                    {element.parella && ` · convertible amb ${element.parella}`}
                  </span>
                </span>
                {onMou && (
                  <>
                    <button
                      type="button"
                      className="boto-icona"
                      aria-label={`Puja «${element.nom}»`}
                      disabled={index === 0}
                      onClick={() => executa(element.id, () => onMou(element.id, -1))}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      className="boto-icona"
                      aria-label={`Baixa «${element.nom}»`}
                      disabled={index === elements.length - 1}
                      onClick={() => executa(element.id, () => onMou(element.id, 1))}
                    >
                      ▼
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="boto-icona"
                  aria-label={`Canvia el nom de «${element.nom}»`}
                  onClick={() => {
                    setError(null)
                    setEditant(element.id)
                  }}
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="boto-icona treu"
                  aria-label={`Esborra «${element.nom}»`}
                  onClick={() => demanaEsborrar(element)}
                >
                  ✕
                </button>
              </div>
            )}
            {error?.id === element.id && (
              <p className="error-camp" role="alert">
                {error.text}
              </p>
            )}
          </li>
        ))}
      </ul>
      <FormulariElement
        tipus={tipus}
        accio={`Afegeix la ${tipus}`}
        onDesa={async (dades) => {
          await onAfegeix(dades)
          onCanvi()
        }}
      />
      {esborrant && (
        <Confirmacio
          titol={`Vols esborrar la ${tipus} «${esborrant.nom}»?`}
          text={
            esborrant.parella
              ? `Cap recepta la fa servir. Si més endavant la tornes a afegir, ja no es convertirà automàticament amb ${esborrant.parella}.`
              : 'Cap recepta la fa servir.'
          }
          accio="Sí, esborra-la"
          cancela="No, conserva-la"
          onAccepta={() => {
            setEsborrant(null)
            void executa(esborrant.id, () => props.onEsborra(esborrant.id))
          }}
          onCancela={() => setEsborrant(null)}
        />
      )}
    </section>
  )
}

interface PropsFormulari {
  tipus: 'categoria' | 'unitat'
  /** Sense `inicial`, el formulari serveix per afegir i es buida després de desar. */
  inicial?: DadesUnitat
  accio: string
  nota?: string
  onDesa: (dades: DadesUnitat) => Promise<void>
  onCancela?: () => void
}

function FormulariElement({ tipus, inicial, accio, nota, onDesa, onCancela }: PropsFormulari) {
  const id = useId()
  const [nom, setNom] = useState(inicial?.nom ?? '')
  const [plural, setPlural] = useState(inicial?.plural ?? '')
  const [error, setError] = useState<string | null>(null)
  const [desant, setDesant] = useState(false)

  async function desa() {
    setDesant(true)
    setError(null)
    try {
      await onDesa({ nom, plural })
      if (!inicial) {
        setNom('')
        setPlural('')
      }
    } catch (motiu) {
      setError(missatgeDe(motiu))
      document.getElementById(id)?.focus()
    }
    setDesant(false)
  }

  return (
    <form
      className="element-formulari"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!desant) void desa()
      }}
    >
      <div className="camps">
        <div className="camp">
          <label htmlFor={id}>
            {inicial ? `Nom de la ${tipus}` : tipus === 'unitat' ? 'Unitat nova' : 'Categoria nova'}
          </label>
          <input
            id={id}
            type="text"
            autoComplete="off"
            maxLength={40}
            autoFocus={inicial !== undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            value={nom}
            onChange={(e) => {
              setNom(e.target.value)
              setError(null)
            }}
          />
        </div>
        {tipus === 'unitat' && (
          <div className="camp">
            <label htmlFor={`${id}-plural`}>Plural (opcional)</label>
            <input
              id={`${id}-plural`}
              type="text"
              autoComplete="off"
              maxLength={40}
              value={plural}
              onChange={(e) => {
                setPlural(e.target.value)
                setError(null)
              }}
            />
          </div>
        )}
      </div>
      {error && (
        <p className="error-camp" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {nota && <p className="detall">{nota}</p>}
      <div className="accions">
        {onCancela && (
          <button type="button" className="boto" onClick={onCancela}>
            Cancel·la
          </button>
        )}
        <button type="submit" className={inicial ? 'boto principal' : 'boto'} disabled={desant}>
          {accio}
        </button>
      </div>
    </form>
  )
}
