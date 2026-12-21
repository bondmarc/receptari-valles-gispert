import { useCallback } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import { Foto } from '../components/Foto'
import type { Repositori } from '../dades/repositori'
import { adreces } from '../navegacio'
import { useCarrega } from '../useCarrega'

export function Llista({ repositori }: { repositori: Repositori }) {
  const carrega = useCarrega(
    useCallback(
      () => Promise.all([repositori.llistaReceptes(), repositori.llistaCategories()]),
      [repositori],
    ),
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const [receptes, categories] = carrega.dades

  return (
    <>
      <div className="capcalera-pantalla">
        <h2>Receptes</h2>
        <div className="accions">
          <a className="boto" href={adreces.configuracio}>
            Configuració
          </a>
          <a className="boto principal" href={adreces.nova}>
            Nova recepta
          </a>
        </div>
      </div>
      {receptes.length === 0 ? (
        <p className="avis">Encara no hi ha cap recepta. Comença amb «Nova recepta».</p>
      ) : (
        <ul className="llista-receptes">
          {receptes.map((recepta) => (
            <li key={recepta.id}>
              <a href={adreces.fitxa(recepta.id)}>
                <span className="resum">
                  <span className="categoria">
                    {categories.find((c) => c.id === recepta.categoriaId)?.nom ?? 'Sense categoria'}
                  </span>
                  <strong>{recepta.titol}</strong>
                  <span className="detall">
                    {recepta.persones} {recepta.persones === 1 ? 'persona' : 'persones'} ·
                    Dificultat {recepta.dificultat} de 5
                  </span>
                </span>
                {recepta.foto && (
                  <Foto
                    id={recepta.foto.miniaturaId}
                    obteFoto={repositori.obteFoto}
                    alt=""
                    className="miniatura"
                  />
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="nota">
        De moment, les receptes i les fotos es guarden només en aquest dispositiu. Si esborres les
        dades del navegador, es perden.
      </p>
    </>
  )
}
