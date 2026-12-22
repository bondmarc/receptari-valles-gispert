import { useCallback, useId, useState } from 'react'
import { Confirmacio } from '../components/Confirmacio'
import { EstatCarrega } from '../components/EstatCarrega'
import type { DadesUsuari, Rol, Usuari } from '../dades/protocol'
import type { Repositori } from '../dades/repositori'
import { missatgeDe } from '../domini/errors'
import { NOMS_ROL, QUE_POT_FER } from '../domini/permisos'
import { adreces } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'

const ROLS_FAMILIA: Rol[] = ['editor', 'autor']

/** Codi acabat de crear. Només es pot veure mentre no se surt de la pantalla. */
interface CodiNou {
  nom: string
  codi: string
}

/** Pantalla per donar i treure accés. Només per a l'administrador. */
export function Usuaris({ repositori }: { repositori: Repositori }) {
  const carrega = useCarrega(
    useCallback(() => repositori.llistaUsuaris(), [repositori]),
    useSituacio(repositori).revisio,
  )
  const [codiNou, setCodiNou] = useState<CodiNou | null>(null)
  const [editant, setEditant] = useState<string | null>(null)
  const [pregunta, setPregunta] = useState<{ usuari: Usuari; que: 'renova' | 'anulla' } | null>(
    null,
  )
  const [error, setError] = useState<{ id: string; text: string } | null>(null)
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />

  async function executa(usuari: Usuari, que: 'renova' | 'anulla') {
    setPregunta(null)
    setError(null)
    setCodiNou(null)
    try {
      if (que === 'anulla') await repositori.anullaCodi(usuari.id)
      else setCodiNou({ nom: usuari.nom, codi: await repositori.renovaCodi(usuari.id) })
    } catch (motiu) {
      setError({ id: usuari.id, text: missatgeDe(motiu) })
    }
  }

  return (
    <>
      <a className="enrere" href={adreces.opcions}>
        ← Opcions
      </a>
      <h2>Usuaris</h2>
      {codiNou && <CodiCreat {...codiNou} />}
      <ul className="elements" aria-label="Usuaris">
        {carrega.dades.map((usuari) => (
          <li key={usuari.id}>
            {editant === usuari.id ? (
              <FormulariUsuari
                inicial={usuari}
                accio="Desa"
                onCancela={() => setEditant(null)}
                onDesa={async (dades) => {
                  await repositori.actualitzaUsuari(usuari.id, dades)
                  setEditant(null)
                }}
              />
            ) : (
              <div className="usuari">
                <span className="nom">
                  {usuari.nom}
                  <span className="detall">
                    {NOMS_ROL[usuari.rol]}
                    {!usuari.actiu && ' · Sense accés'}
                  </span>
                </span>
                <div className="accions">
                  <button
                    type="button"
                    className="boto"
                    aria-label={`Edita ${usuari.nom}`}
                    onClick={() => setEditant(usuari.id)}
                  >
                    Edita
                  </button>
                  {usuari.rol !== 'administrador' && (
                    <button
                      type="button"
                      className="boto"
                      aria-label={
                        usuari.actiu
                          ? `Codi nou per a ${usuari.nom}`
                          : `Torna a donar accés a ${usuari.nom}`
                      }
                      onClick={() =>
                        usuari.actiu
                          ? setPregunta({ usuari, que: 'renova' })
                          : void executa(usuari, 'renova')
                      }
                    >
                      {usuari.actiu ? 'Codi nou' : 'Torna a donar accés'}
                    </button>
                  )}
                  {usuari.rol !== 'administrador' && usuari.actiu && (
                    <button
                      type="button"
                      className="boto perill-suau"
                      aria-label={`Treu l'accés a ${usuari.nom}`}
                      onClick={() => setPregunta({ usuari, que: 'anulla' })}
                    >
                      Treu l'accés
                    </button>
                  )}
                </div>
              </div>
            )}
            {error?.id === usuari.id && (
              <p className="error-camp" role="alert">
                {error.text}
              </p>
            )}
          </li>
        ))}
      </ul>
      <section className="usuari-nou">
        <h3>Afegeix un usuari</h3>
        <FormulariUsuari
          accio="Crea l'usuari i el codi"
          onDesa={async (dades) => {
            setCodiNou(null)
            const codi = await repositori.creaUsuari(dades)
            setCodiNou({ nom: dades.nom.trim(), codi })
          }}
        />
      </section>
      {pregunta?.que === 'renova' && (
        <Confirmacio
          titol={`Vols crear un codi nou per a ${pregunta.usuari.nom}?`}
          text="El codi actual deixarà de funcionar i haurà d'escriure el nou a tots els seus dispositius."
          accio="Sí, crea'l"
          cancela="No, deixa-ho igual"
          onAccepta={() => void executa(pregunta.usuari, 'renova')}
          onCancela={() => setPregunta(null)}
        />
      )}
      {pregunta?.que === 'anulla' && (
        <Confirmacio
          titol={`Vols treure l'accés a ${pregunta.usuari.nom}?`}
          text="No podrà tornar a entrar ni desar res. Les receptes que ha creat es conserven, i li pots tornar a donar accés més endavant."
          accio="Sí, treu-li l'accés"
          cancela="No, deixa-ho igual"
          onAccepta={() => void executa(pregunta.usuari, 'anulla')}
          onCancela={() => setPregunta(null)}
        />
      )}
    </>
  )
}

function CodiCreat({ nom, codi }: CodiNou) {
  const [copiat, setCopiat] = useState<boolean | null>(null)
  return (
    <div className="codi-nou" role="status">
      <p>
        Codi d'accés de <strong>{nom}</strong>:
      </p>
      <code>{codi}</code>
      <p>
        Copia'l i envia-l'hi ara. Quan surtis d'aquesta pantalla no es podrà tornar a veure; si es
        perd, en pots crear un de nou.
      </p>
      <button
        type="button"
        className="boto"
        onClick={() => {
          navigator.clipboard.writeText(codi).then(
            () => setCopiat(true),
            () => setCopiat(false),
          )
        }}
      >
        Copia el codi
      </button>
      {copiat !== null && (
        <p className="detall">
          {copiat ? 'Copiat.' : "No s'ha pogut copiar. Selecciona'l i copia'l a mà."}
        </p>
      )}
    </div>
  )
}

interface PropsFormulari {
  inicial?: Usuari
  accio: string
  onDesa: (dades: DadesUsuari) => Promise<void>
  onCancela?: () => void
}

function FormulariUsuari({ inicial, accio, onDesa, onCancela }: PropsFormulari) {
  const id = useId()
  const [nom, setNom] = useState(inicial?.nom ?? '')
  const [rol, setRol] = useState<Rol>(inicial?.rol ?? 'editor')
  const [error, setError] = useState<string | null>(null)
  const [desant, setDesant] = useState(false)

  async function desa() {
    setDesant(true)
    setError(null)
    try {
      await onDesa({ nom, rol })
      if (!inicial) setNom('')
    } catch (motiu) {
      setError(missatgeDe(motiu))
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
      <div className="camp">
        <label htmlFor={id}>{inicial ? 'Nom' : "Nom de l'usuari nou"}</label>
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
      {error && (
        <p className="error-camp" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {inicial?.rol !== 'administrador' && (
        <fieldset className="tria-rol">
          <legend>Què podrà fer</legend>
          {ROLS_FAMILIA.map((opcio) => (
            <label key={opcio}>
              <input
                type="radio"
                name={`${id}-rol`}
                checked={rol === opcio}
                onChange={() => setRol(opcio)}
              />
              <span>
                <strong>{NOMS_ROL[opcio]}</strong>
                <span className="detall">{QUE_POT_FER[opcio]}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="accions">
        {onCancela && (
          <button type="button" className="boto" onClick={onCancela}>
            Cancel·la
          </button>
        )}
        <button type="submit" className="boto principal" disabled={desant}>
          {desant ? 'Desant…' : accio}
        </button>
      </div>
    </form>
  )
}
