import { useCallback, useState } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import type { Repositori } from '../dades/repositori'
import { formulariBuit, formulariDeRecepta } from '../domini/formulari'
import { potEditar } from '../domini/permisos'
import { adreces, navega } from '../navegacio'
import { useCarrega, useSituacio } from '../useCarrega'
import { FormulariRecepta } from './FormulariRecepta'
import { NoTrobada } from './NoTrobada'

/** Pantalla per crear una recepta (sense `id`) o editar-ne una (amb `id`). */
export function Edicio({ repositori, id }: { repositori: Repositori; id?: string }) {
  const { jo } = useSituacio(repositori)
  // El mateix a cada intent de desar: si es talla la connexió i es torna a provar, no es duplica.
  const [idNova] = useState(() => crypto.randomUUID())
  const carrega = useCarrega(
    useCallback(async () => {
      const [recepta, categories, unitats] = await Promise.all([
        id === undefined ? undefined : repositori.obteRecepta(id),
        repositori.llistaCategories(),
        repositori.llistaUnitats(),
      ])
      if (id !== undefined && !recepta) return null
      const inicial = recepta ? formulariDeRecepta(recepta) : formulariBuit()
      return { recepta, formulari: { inicial, categories, unitats } }
    }, [repositori, id]),
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  if (!carrega.dades) return <NoTrobada />
  const { recepta, formulari } = carrega.dades
  if (recepta && !potEditar(jo, recepta))
    return <p className="avis">Només pots corregir les receptes que has creat tu.</p>

  return (
    <>
      <h2>{id === undefined ? 'Nova recepta' : 'Edita la recepta'}</h2>
      <FormulariRecepta
        {...formulari}
        obteFoto={repositori.obteFoto}
        onDesa={async (dades, fotosNoves) => {
          const desada =
            id === undefined
              ? await repositori.creaRecepta(dades, fotosNoves, idNova)
              : await repositori.actualitzaRecepta(id, dades, fotosNoves, recepta?.versio)
          navega(adreces.fitxa(desada.id), { substitueix: true, descartaCanvis: true })
        }}
        onCancela={() =>
          navega(id === undefined ? adreces.llista : adreces.fitxa(id), { substitueix: true })
        }
      />
    </>
  )
}
