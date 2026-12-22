import { beforeEach, describe, expect, it } from 'vitest'
import { creaReceptesLocals } from './receptesLocals'
import type { DadesRecepta } from './tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from './valorsInicials'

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

beforeEach(() => {
  nomBase = crypto.randomUUID()
})

describe("Receptes d'abans de compartir el receptari", () => {
  const recepta = { ...TRUITA, id: 'r1', creadaEl: '2026-12-01', modificadaEl: '2026-12-02' }
  const pa = { id: 'pa', nom: 'Pa', ordre: 9 }

  /** Crea la base de dades tal com la deixava cada fase: la 1, sense conversions; la 3, amb fotos. */
  function creaBaseAntiga(
    versio: 1 | 2 | 3,
    receptes: object[] = [recepta],
    fotos: string[] = [],
  ): Promise<void> {
    return new Promise((resol, rebutja) => {
      const peticio = indexedDB.open(nomBase, versio)
      peticio.onupgradeneeded = () => {
        const base = peticio.result
        const magatzem = base.createObjectStore('receptes', { keyPath: 'id' })
        receptes.forEach((r) => magatzem.add(r))
        if (versio === 3) {
          const magatzemFotos = base.createObjectStore('fotos', { keyPath: 'id' })
          fotos.forEach((id) =>
            magatzemFotos.add({
              id,
              tipus: 'image/jpeg',
              bytes: new TextEncoder().encode(id).buffer,
            }),
          )
        }
        const categories = base.createObjectStore('categories', { keyPath: 'id' })
        ;[...CATEGORIES_INICIALS, pa].forEach((c) => categories.add(c))
        const unitats = base.createObjectStore('unitats', { keyPath: 'id' })
        UNITATS_INICIALS.forEach(({ conversio, ...unitat }) =>
          unitats.add(versio >= 2 && conversio ? { ...unitat, conversio } : unitat),
        )
      }
      peticio.onsuccess = () => {
        peticio.result.close()
        resol()
      }
      peticio.onerror = () => rebutja(peticio.error)
    })
  }

  it.each([1, 2] as const)(
    'des de la fase %d, conserva receptes i configuració',
    async (versio) => {
      await creaBaseAntiga(versio)
      expect(await creaReceptesLocals(nomBase)()).toMatchObject({
        receptes: [recepta],
        categories: [...CATEGORIES_INICIALS, pa],
        unitats: UNITATS_INICIALS,
      })
    },
  )

  it('des de la fase 3, treu les fotos dels passos i conserva la resta', async () => {
    const foto = { id: 'f-plat', miniaturaId: 'f-mini' }
    const ambFotos = {
      ...recepta,
      foto,
      passos: [
        { id: 'p1', text: 'Batre', fotoId: 'f-1' },
        { id: 'p2', text: '', fotoId: 'f-2' },
        { id: 'p3', text: 'Coure' },
      ],
    }
    const nomesFotos = { ...recepta, id: 'r2', passos: [{ id: 'p4', text: '', fotoId: 'f-3' }] }
    const sense = { ...recepta, id: 'r3' }
    await creaBaseAntiga(
      3,
      [ambFotos, nomesFotos, sense],
      ['f-plat', 'f-mini', 'f-1', 'f-2', 'f-3'],
    )

    const { receptes, obteFoto } = await creaReceptesLocals(nomBase)()
    const recuperada = (id: string) => receptes.find((r) => r.id === id)
    expect(recuperada('r1')).toEqual({
      ...recepta,
      foto,
      passos: [
        { id: 'p1', text: 'Batre' },
        { id: 'p3', text: 'Coure' },
      ],
    })
    expect(recuperada('r2')).toEqual({ ...nomesFotos, passos: [] })
    expect(recuperada('r3')).toEqual(sense)
    expect(await (await obteFoto('f-plat'))?.text()).toBe('f-plat')
    expect(await (await obteFoto('f-mini'))?.text()).toBe('f-mini')
    expect(await obteFoto('f-1')).toBeUndefined()
    expect(await obteFoto('f-3')).toBeUndefined()
  })
})
