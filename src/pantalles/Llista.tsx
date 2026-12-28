import { useCallback } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import { EstatSincronia } from '../components/EstatSincronia'
import { Foto } from '../components/Foto'
import type { Repositori } from '../dades/repositori'
import type { Tipologia } from '../dades/tipus'
import { avisCopia } from '../domini/copia'
import { FILTRE_BUIT, filtraReceptes, type Filtre } from '../domini/cerca'
import { nomTipologia, TIPOLOGIES, tipologiaDe } from '../domini/tipologia'
import { adreces } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'

interface Props {
  repositori: Repositori
  filtre: Filtre
  onFiltre: (filtre: Filtre) => void
}

export function Llista({ repositori, filtre, onFiltre }: Props) {
  const { jo, copiaEl, revisio } = useSituacio(repositori)
  const carrega = useCarrega(
    useCallback(
      () => Promise.all([repositori.llistaReceptes(), repositori.llistaCategories()]),
      [repositori],
    ),
    revisio,
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  const [receptes, categories] = carrega.dades
  // Una categoria marcada es pot haver esborrat a Configuració.
  const marcades = filtre.categories.filter((id) => categories.some((c) => c.id === id))
  const trobades = filtraReceptes(receptes, { ...filtre, categories: marcades })
  const recordatori = jo?.rol === 'administrador' && avisCopia(copiaEl, receptes.length)
  const filtrant = filtre.text.trim() !== '' || marcades.length > 0 || filtre.tipologies.length > 0

  const canviaCategoria = (id: string) =>
    onFiltre({
      ...filtre,
      categories: marcades.includes(id) ? marcades.filter((m) => m !== id) : [...marcades, id],
    })

  const canviaTipologia = (id: Tipologia) =>
    onFiltre({
      ...filtre,
      tipologies: filtre.tipologies.includes(id)
        ? filtre.tipologies.filter((t) => t !== id)
        : [...filtre.tipologies, id],
    })

  return (
    <>
      <div className="capcalera-pantalla">
        <h2>Receptes</h2>
        <div className="accions">
          <a className="boto" href={adreces.opcions}>
            Opcions
          </a>
          <a className="boto principal" href={adreces.nova}>
            Nova recepta
          </a>
        </div>
      </div>
      <EstatSincronia repositori={repositori} />
      {recordatori && (
        <p className="recordatori">
          {recordatori} <a href={adreces.copia}>Fes-ne una ara</a>
        </p>
      )}
      {receptes.length > 0 && (
        <form
          role="search"
          className="cerca"
          onSubmit={(e) => {
            e.preventDefault()
            // Al mòbil, «Cerca» amaga el teclat perquè es vegin els resultats.
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          }}
        >
          <div className="camp">
            <label htmlFor="cerca">Cerca per títol o ingredient</label>
            <input
              id="cerca"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Per exemple, bacallà"
              value={filtre.text}
              onChange={(e) => onFiltre({ ...filtre, text: e.target.value })}
            />
          </div>
          <div role="group" aria-label="Filtra per tipus de recepta" className="filtre">
            <span className="nom-filtre">Tipus de recepta</span>
            {TIPOLOGIES.map(({ id, nom }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filtre.tipologies.includes(id)}
                onClick={() => canviaTipologia(id)}
              >
                {nom}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Filtra per categoria" className="filtre">
            <span className="nom-filtre">Categoria</span>
            {categories.map(({ id, nom }) => (
              <button
                key={id}
                type="button"
                aria-pressed={marcades.includes(id)}
                onClick={() => canviaCategoria(id)}
              >
                {nom}
              </button>
            ))}
          </div>
          <div className="resultat-cerca">
            <p role="status" className="detall">
              {filtrant && `${trobades.length} de ${receptes.length} receptes`}
            </p>
            {filtrant && (
              <button type="button" className="boto" onClick={() => onFiltre(FILTRE_BUIT)}>
                Treu els filtres
              </button>
            )}
          </div>
        </form>
      )}
      {receptes.length === 0 ? (
        <p className="avis">Encara no hi ha cap recepta. Comença amb «Nova recepta».</p>
      ) : trobades.length === 0 ? (
        <p className="avis">Cap recepta no compleix aquesta cerca.</p>
      ) : (
        <ul className="llista-receptes">
          {trobades.map((recepta) => (
            <li key={recepta.id}>
              <a href={adreces.fitxa(recepta.id)}>
                <span className="resum">
                  <span className="categoria">
                    {tipologiaDe(recepta) !== 'normal' && (
                      <span className="tipologia">{nomTipologia(tipologiaDe(recepta))}</span>
                    )}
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
    </>
  )
}
