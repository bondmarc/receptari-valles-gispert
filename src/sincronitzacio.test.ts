import { expect, it, vi } from 'vitest'
import type { Repositori } from './dades/repositori'
import { adreces, navega } from './navegacio'
import { ESPERA, vigilaSincronitzacio } from './sincronitzacio'

it("sincronitza en obrir i en tornar-hi al cap d'una estona, però mai mentre s'edita", () => {
  vi.useFakeTimers()
  const sincronitza = vi.fn(async () => undefined)
  const situacio = vi.fn(() => ({ avis: null as string | null }))
  vigilaSincronitzacio({ sincronitza, situacio } as unknown as Repositori)
  const torna = () => document.dispatchEvent(new Event('visibilitychange'))
  expect(sincronitza).toHaveBeenCalledTimes(1)

  torna()
  window.dispatchEvent(new Event('online'))
  expect(sincronitza).toHaveBeenCalledTimes(1)

  vi.advanceTimersByTime(ESPERA)
  navega(adreces.nova)
  torna()
  expect(sincronitza).toHaveBeenCalledTimes(1)
  navega(adreces.llista)
  torna()
  expect(sincronitza).toHaveBeenCalledTimes(2)

  situacio.mockReturnValue({ avis: 'No hi ha connexió' })
  window.dispatchEvent(new Event('online'))
  expect(sincronitza).toHaveBeenCalledTimes(3)
  vi.useRealTimers()
})
