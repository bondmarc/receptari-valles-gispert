import { useCallback } from 'react'
import { EstatCarrega } from '../components/EstatCarrega'
import type { Repositori } from '../dades/repositori'
import { formulariBuit, formulariDeRecepta } from '../domini/formulari'
import { adreces, navega } from '../navegacio'
import { useCarrega } from '../useCarrega'
import { FormulariRecepta } from './FormulariRecepta'
import { NoTrobada } from './NoTrobada'

/** Pantalla per crear una recepta (sense `id`) o editar-ne una (amb `id`). */
export function Edicio({ repositori, id }: { repositori: Repositori; id?: string }) {
  const carrega = useCarrega(
    useCallback(async () => {
      const [recepta, categories, unitats] = await Promise.all([
        id === undefined ? undefined : repositori.obteRecepta(id),
        repositori.llistaCategories(),
        repositori.llistaUnitats(),
      ])
      if (id !== undefined && !recepta) return null
      const inicial = recepta ? formulariDeRecepta(recepta) : formulariBuit()
      return { inicial, categories, unitats }
    }, [repositori, id]),
  )
  if (carrega.estat !== 'llest') return <EstatCarrega estat={carrega.estat} />
  if (!carrega.dades) return <NoTrobada />

  return (
    <>
      <h2>{id === undefined ? 'Nova recepta' : 'Edita la recepta'}</h2>
      <FormulariRecepta
        {...carrega.dades}
        obteFoto={repositori.obteFoto}
        onDesa={async (dades, fotosNoves) => {
          const desada =
            id === undefined
              ? await repositori.creaRecepta(dades, fotosNoves)
              : await repositori.actualitzaRecepta(id, dades, fotosNoves)
          navega(adreces.fitxa(desada.id), { substitueix: true, descartaCanvis: true })
        }}
        onCancela={() =>
          navega(id === undefined ? adreces.llista : adreces.fitxa(id), { substitueix: true })
        }
      />
    </>
  )
}
