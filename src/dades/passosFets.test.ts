import { afterEach, describe, expect, it, vi } from 'vitest'
import { creaNuvol } from '../test/nuvol'
import { CADUCITAT, creaPassosFets } from './passosFets'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Passos fets', () => {
  it('es conserven en tornar a obrir l’app, per separat a cada recepta', () => {
    const clau = crypto.randomUUID()
    const fets = creaPassosFets(clau)
    fets.desa('r1', ['p1'])
    fets.desa('r2', ['p2', 'p3'])
    const reoberta = creaPassosFets(clau)
    expect(reoberta.llegeix('r1')).toEqual(['p1'])
    expect(reoberta.llegeix('r2')).toEqual(['p2', 'p3'])
    expect(reoberta.llegeix('r3')).toEqual([])
  })

  it("caduquen un dia després de l'última marca", () => {
    vi.useFakeTimers()
    const fets = creaPassosFets(crypto.randomUUID())
    fets.desa('r1', ['p1'])
    vi.advanceTimersByTime(CADUCITAT - 1)
    expect(fets.llegeix('r1')).toEqual(['p1'])
    vi.advanceTimersByTime(1)
    expect(fets.llegeix('r1')).toEqual([])
  })

  it('funcionen mentre l’app és oberta si el navegador no deixa guardar res', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('ple')
    })
    const fets = creaPassosFets(crypto.randomUUID())
    fets.desa('r1', ['p1'])
    expect(fets.llegeix('r1')).toEqual(['p1'])
  })

  it("no gasten cap petició al servidor i s'esborren en sortir", async () => {
    const nuvol = creaNuvol()
    const repositori = await nuvol.administrador()
    const abans = nuvol.xarxa.peticions.length
    repositori.desaPassosFets('r1', ['p1'])
    expect(repositori.passosFets('r1')).toEqual(['p1'])
    expect(nuvol.xarxa.peticions).toHaveLength(abans)
    await repositori.surt()
    expect(repositori.passosFets('r1')).toEqual([])
  })
})
