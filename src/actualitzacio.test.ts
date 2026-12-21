import { beforeEach, describe, expect, it, vi } from 'vitest'
import { vigilaActualitzacions } from './actualitzacio'
import { adreces, navega } from './navegacio'

/** Imita el service worker del navegador. */
function prepara({ instalada }: { instalada: boolean }) {
  const update = vi.fn(() => Promise.resolve())
  const serveis = Object.assign(new EventTarget(), {
    controller: instalada ? {} : null,
    register: vi.fn(() => Promise.resolve({ update })),
  })
  const recarrega = vi.fn()
  vigilaActualitzacions(serveis as unknown as ServiceWorkerContainer, recarrega)
  return {
    update,
    recarrega,
    arribaVersio: () => serveis.dispatchEvent(new Event('controllerchange')),
  }
}

beforeEach(() => navega(adreces.llista, { descartaCanvis: true }))

describe("Actualització de l'app", () => {
  it('recarrega sola quan arriba una versió nova i es veu la llista', () => {
    const { recarrega, arribaVersio } = prepara({ instalada: true })
    arribaVersio()
    expect(recarrega).toHaveBeenCalledTimes(1)
  })

  it("no recarrega el primer cop que s'instal·la, però sí a la versió següent", () => {
    const { recarrega, arribaVersio } = prepara({ instalada: false })
    arribaVersio()
    expect(recarrega).not.toHaveBeenCalled()
    arribaVersio()
    expect(recarrega).toHaveBeenCalledTimes(1)
  })

  it.each([adreces.nova, adreces.edita('x'), adreces.configuracio, adreces.fitxa('x')])(
    'a %s espera que es torni a la llista',
    (adreca) => {
      const { recarrega, arribaVersio } = prepara({ instalada: true })
      navega(adreca)
      arribaVersio()
      expect(recarrega).not.toHaveBeenCalled()
      navega(adreces.llista)
      expect(recarrega).toHaveBeenCalledTimes(1)
    },
  )

  it("busca una versió nova cada vegada que es torna a l'app", async () => {
    const { update } = prepara({ instalada: true })
    await Promise.resolve()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(update).toHaveBeenCalledTimes(1)
  })
})
