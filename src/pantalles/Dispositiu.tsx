import { useCallback, useState } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import { TriaReceptes } from '../components/TriaReceptes'
import type { LlegeixLocals } from '../dades/receptesLocals'
import type { Repositori } from '../dades/repositori'
import { adreces } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'

interface Props {
  repositori: Repositori
  llegeixLocals: LlegeixLocals
}

/** Receptes d'abans de la fase 5, que només són en aquest dispositiu: es poden pujar. */
export function Dispositiu({ repositori, llegeixLocals }: Props) {
  const [fet, setFet] = useState<string | null>(null)
  const carrega = useCarrega(
    useCallback(
      () => Promise.all([llegeixLocals(), repositori.llistaReceptes()]),
      [repositori, llegeixLocals],
    ),
    useSituacio(repositori).revisio,
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const [locals, compartides] = carrega.dades
  const pendents = locals.receptes.filter(({ id }) => !compartides.some((c) => c.id === id))

  return (
    <>
      <a className="enrere" href={adreces.opcions}>
        ← Opcions
      </a>
      <h2>Receptes d'aquest dispositiu</h2>
      {fet && (
        <p className="fet" role="status">
          {fet}
        </p>
      )}
      {pendents.length === 0 ? (
        <p>
          {locals.receptes.length === 0
            ? "En aquest dispositiu no hi ha cap recepta d'abans de compartir el receptari."
            : 'Totes les receptes que hi havia en aquest dispositiu ja són al receptari compartit.'}
        </p>
      ) : (
        <>
          <p>
            Aquestes receptes són d'abans de compartir el receptari i només les veus aquí. Marca les
            que vulguis pujar perquè les vegi tothom. Les altres es queden on són.
          </p>
          <TriaReceptes
            repositori={repositori}
            importacio={{ origen: locals, esCopia: false }}
            candidates={pendents.map((recepta) => ({ recepta, marcada: false }))}
            accio={(nombre) => (nombre === 1 ? 'Puja 1 recepta' : `Puja ${nombre} receptes`)}
            onFet={setFet}
          />
        </>
      )}
    </>
  )
}
