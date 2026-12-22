import { useCallback, useRef, useState, type ChangeEvent } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import { TriaReceptes, type Candidata } from '../components/TriaReceptes'
import type { Repositori } from '../dades/repositori'
import type { Recepta } from '../dades/tipus'
import { creaCopia, obreCopia } from '../domini/copia'
import { textDia, textMoment } from '../domini/dates'
import { missatgeDe } from '../domini/errors'
import { mateixContingut } from '../domini/importa'
import { adreces } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'

/** Còpia de seguretat: baixar-la i recuperar-ne receptes. Només per a l'administrador. */
export function Copia({ repositori }: { repositori: Repositori }) {
  return (
    <>
      <a className="enrere" href={adreces.opcions}>
        ← Opcions
      </a>
      <h2>Còpia de seguretat</h2>
      <div className="configuracio">
        <Baixa repositori={repositori} />
        <Restaura repositori={repositori} />
      </div>
    </>
  )
}

function desaFitxer(nom: string, fitxer: Blob) {
  const url = URL.createObjectURL(fitxer)
  const enllac = document.createElement('a')
  enllac.href = url
  enllac.download = nom
  document.body.append(enllac)
  enllac.click()
  enllac.remove()
  // Alguns navegadors comencen a llegir el fitxer una mica després del clic.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function Baixa({ repositori }: { repositori: Repositori }) {
  const { copiaEl } = useSituacio(repositori)
  const [preparant, setPreparant] = useState(false)
  const [resultat, setResultat] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function baixa() {
    setPreparant(true)
    setResultat(null)
    setError(null)
    try {
      // La còpia ha de portar també els últims canvis dels altres.
      await repositori.sincronitza()
      const { avis } = repositori.situacio()
      if (avis) {
        setError(`No s'ha fet la còpia. ${avis}`)
      } else {
        const { nom, fitxer, receptes, fotosPerdudes } = await creaCopia(repositori)
        desaFitxer(nom, fitxer)
        await repositori.anotaCopia()
        setResultat(
          `S'ha baixat «${nom}», amb ${receptes} ${receptes === 1 ? 'recepta' : 'receptes'}. Comprova que és a la carpeta de baixades i copia'l a OneDrive.`,
        )
        if (fotosPerdudes > 0)
          setError(
            `Hi falten ${fotosPerdudes} imatges que no s'han pogut llegir. Torna-ho a provar més tard.`,
          )
      }
    } catch (motiu) {
      setError(missatgeDe(motiu))
    }
    setPreparant(false)
  }

  return (
    <section>
      <h3>Fes una còpia</h3>
      <p>
        Es baixa un fitxer amb totes les receptes i les fotos. Fes-ho des de l'ordinador, un cop al
        mes, i guarda'l a OneDrive. No hi ha cap codi d'accés.
      </p>
      <p className="detall">
        {copiaEl ? `Última còpia: ${textMoment(copiaEl)}.` : "Encara no se n'ha fet cap."}
      </p>
      <button
        type="button"
        className="boto principal"
        disabled={preparant}
        onClick={() => void baixa()}
      >
        {preparant ? 'Preparant la còpia…' : 'Baixa la còpia'}
      </button>
      {resultat && (
        <p className="fet" role="status">
          {resultat}
        </p>
      )}
      {error && (
        <p className="error-camp" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

function Restaura({ repositori }: { repositori: Repositori }) {
  const camp = useRef<HTMLInputElement>(null)
  const [copia, setCopia] = useState<Awaited<ReturnType<typeof obreCopia>> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fet, setFet] = useState<string | null>(null)
  const carrega = useCarrega(
    useCallback(() => repositori.llistaReceptes(), [repositori]),
    useSituacio(repositori).revisio,
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const candidates = copia ? compara(copia.origen.receptes, carrega.dades) : []

  async function tria(e: ChangeEvent<HTMLInputElement>) {
    const { target } = e
    const fitxer = target.files?.[0]
    if (!fitxer) return
    setError(null)
    setFet(null)
    setCopia(null)
    try {
      setCopia(await obreCopia(fitxer))
    } catch (motiu) {
      setError(missatgeDe(motiu))
    }
    target.value = ''
  }

  return (
    <section>
      <h3>Recupera receptes d'una còpia</h3>
      <p>
        Tria el fitxer d'una còpia i marca què vols recuperar. Les receptes creades després de la
        còpia no es toquen.
      </p>
      <button type="button" className="boto" onClick={() => camp.current?.click()}>
        Tria el fitxer de la còpia
      </button>
      <input
        ref={camp}
        type="file"
        accept=".zip,application/zip"
        hidden
        aria-label="Fitxer de la còpia"
        onChange={(e) => void tria(e)}
      />
      {error && (
        <p className="error-camp" role="alert">
          {error}
        </p>
      )}
      {fet && (
        <p className="fet" role="status">
          {fet}
        </p>
      )}
      {copia && (
        <>
          <p>
            Còpia del {textDia(copia.creadaEl)}, amb {copia.origen.receptes.length} receptes.{' '}
            {candidates.length === 0 && 'Totes són iguals que les actuals: no cal recuperar res.'}
          </p>
          {candidates.length > 0 && (
            <TriaReceptes
              key={copia.creadaEl}
              repositori={repositori}
              importacio={copia}
              candidates={candidates}
              accio={(nombre) => (nombre === 1 ? 'Recupera 1 recepta' : `Recupera'n ${nombre}`)}
              onFet={setFet}
            />
          )}
        </>
      )}
    </section>
  )
}

/** Receptes de la còpia que ara falten, que surten marcades, o que han canviat, que no. */
function compara(antigues: Recepta[], actuals: Recepta[]): Candidata[] {
  return antigues.flatMap((recepta) => {
    const actual = actuals.find(({ id }) => id === recepta.id)
    if (!actual) return { recepta, marcada: true, nota: "S'ha esborrat del receptari." }
    if (mateixContingut(recepta, actual)) return []
    return {
      recepta,
      marcada: false,
      nota: `Ha canviat després de la còpia (${textMoment(actual.modificadaEl)}). Si la recuperes, es perdran aquests canvis.`,
    }
  })
}
