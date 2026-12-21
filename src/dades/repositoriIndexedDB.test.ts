import { beforeEach, describe, expect, it } from 'vitest'
import type { Repositori } from './repositori'
import { creaRepositoriIndexedDB } from './repositoriIndexedDB'
import type { DadesRecepta } from './tipus'

const TRUITA: DadesRecepta = {
  titol: 'Truita',
  categoriaId: 'altres',
  persones: 2,
  dificultat: 1,
  ingredients: [
    { id: 'i1', nom: 'Ous', quantitat: 3, unitatId: null },
    { id: 'i2', nom: 'Sal', quantitat: null, unitatId: null },
  ],
  passos: [
    { id: 'p1', text: 'Batre' },
    { id: 'p2', text: 'Coure' },
  ],
}

let nomBase: string
let repositori: Repositori

beforeEach(() => {
  nomBase = crypto.randomUUID()
  repositori = creaRepositoriIndexedDB(nomBase)
})

describe('Magatzem de receptes al dispositiu', () => {
  it('desa una recepta i la conserva en tornar a obrir la base de dades', async () => {
    const creada = await repositori.creaRecepta(TRUITA)
    const reoberta = creaRepositoriIndexedDB(nomBase)
    expect(await reoberta.obteRecepta(creada.id)).toEqual(creada)
    expect(creada).toMatchObject(TRUITA)
  })

  it('llista les receptes per ordre alfabètic català', async () => {
    for (const titol of ['Paella', 'Àpat de festa', 'Bacallà'])
      await repositori.creaRecepta({ ...TRUITA, titol })
    const titols = (await repositori.llistaReceptes()).map((r) => r.titol)
    expect(titols).toEqual(['Àpat de festa', 'Bacallà', 'Paella'])
  })

  it('actualitza una recepta sense duplicar-la ni perdre la data de creació', async () => {
    const creada = await repositori.creaRecepta(TRUITA)
    await repositori.actualitzaRecepta(creada.id, { ...TRUITA, titol: 'Truita francesa' })
    const receptes = await repositori.llistaReceptes()
    expect(receptes).toHaveLength(1)
    expect(receptes[0]).toMatchObject({
      id: creada.id,
      titol: 'Truita francesa',
      creadaEl: creada.creadaEl,
    })
  })

  it('no deixa actualitzar una recepta que ja no existeix', async () => {
    await expect(repositori.actualitzaRecepta('cap', TRUITA)).rejects.toThrow('ja no existeix')
    expect(await repositori.llistaReceptes()).toEqual([])
  })

  it('esborra només la recepta indicada', async () => {
    const primera = await repositori.creaRecepta(TRUITA)
    const segona = await repositori.creaRecepta(TRUITA)
    await repositori.esborraRecepta(primera.id)
    expect(await repositori.obteRecepta(primera.id)).toBeUndefined()
    expect(await repositori.obteRecepta(segona.id)).toEqual(segona)
  })

  it('porta les categories i les unitats inicials com a dades, en ordre', async () => {
    expect((await repositori.llistaCategories()).map((c) => c.nom)).toEqual([
      'Carn',
      'Peix',
      'Sopa',
      'Amanida',
      'Pasta/Arròs',
      'Verdura',
      'Postres',
      'Altres',
    ])
    expect((await repositori.llistaUnitats()).map((u) => u.nom)).toEqual([
      'g',
      'kg',
      'ml',
      'L',
      'unitat',
      'cullerada',
      'culleradeta',
      'pessic',
    ])
  })
})
