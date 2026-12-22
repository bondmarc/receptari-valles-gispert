import { useCallback, useState } from 'react'
import { Confirmacio } from '../components/Confirmacio'
import { EstatSincronia } from '../components/EstatSincronia'
import type { LlegeixLocals } from '../dades/receptesLocals'
import type { Repositori } from '../dades/repositori'
import { textDia } from '../domini/dates'
import { missatgeDe } from '../domini/errors'
import { NOMS_ROL, QUE_POT_FER } from '../domini/permisos'
import { adreces, navega } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'

interface Props {
  repositori: Repositori
  llegeixLocals: LlegeixLocals
}

export function Opcions({ repositori, llegeixLocals }: Props) {
  const { jo, copiaEl, revisio } = useSituacio(repositori)
  const [confirmant, setConfirmant] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const carrega = useCarrega(
    useCallback(async () => {
      const [{ receptes }, compartides] = await Promise.all([
        llegeixLocals(),
        repositori.llistaReceptes(),
      ])
      return receptes.filter(({ id }) => !compartides.some((c) => c.id === id)).length
    }, [repositori, llegeixLocals]),
    revisio,
  )
  const perPujar = carrega.estat === 'llest' ? carrega.dades : 0
  if (!jo) return null

  async function surt() {
    setConfirmant(false)
    try {
      await repositori.surt()
      navega(adreces.llista, { substitueix: true })
    } catch (motiu) {
      setError(missatgeDe(motiu))
    }
  }

  return (
    <>
      <a className="enrere" href={adreces.llista}>
        ← Totes les receptes
      </a>
      <h2>Opcions</h2>
      <p>
        Has entrat com a <strong>{jo.nom}</strong>
        {jo.nom !== NOMS_ROL[jo.rol] && ` (${NOMS_ROL[jo.rol].toLowerCase()})`}.
      </p>
      <p className="detall">{QUE_POT_FER[jo.rol]}</p>
      <EstatSincronia repositori={repositori} />
      <ul className="opcions">
        {jo.rol === 'administrador' && (
          <>
            <Opcio
              adreca={adreces.usuaris}
              nom="Usuaris"
              detall="Dona o treu accés a la família."
            />
            <Opcio
              adreca={adreces.configuracio}
              nom="Configuració"
              detall="Categories i unitats de les receptes."
            />
            <Opcio
              adreca={adreces.copia}
              nom="Còpia de seguretat"
              detall={
                copiaEl ? `L'última és del ${textDia(copiaEl)}.` : "Encara no se n'ha fet cap."
              }
            />
          </>
        )}
        <Opcio
          adreca={adreces.dispositiu}
          nom="Receptes d'aquest dispositiu"
          detall={
            perPujar === 0
              ? 'No en queda cap per pujar al receptari compartit.'
              : perPujar === 1
                ? "N'hi ha 1 que no és al receptari compartit."
                : `N'hi ha ${perPujar} que no són al receptari compartit.`
          }
        />
      </ul>
      {error && (
        <p className="error-camp" role="alert">
          {error}
        </p>
      )}
      <div className="accions">
        <button type="button" className="boto perill-suau" onClick={() => setConfirmant(true)}>
          Surt d'aquest dispositiu
        </button>
      </div>
      {confirmant && (
        <Confirmacio
          titol="Vols sortir del receptari?"
          text="S'esborrarà la còpia de les receptes compartides d'aquest dispositiu. Les receptes no es perden: per tornar-les a veure hauràs d'escriure el teu codi."
          accio="Sí, surt"
          cancela="No, queda't"
          onAccepta={() => void surt()}
          onCancela={() => setConfirmant(false)}
        />
      )}
    </>
  )
}

function Opcio({ adreca, nom, detall }: { adreca: string; nom: string; detall: string }) {
  return (
    <li>
      <a href={adreca}>
        <strong>{nom}</strong>
        <span className="detall">{detall}</span>
      </a>
    </li>
  )
}
