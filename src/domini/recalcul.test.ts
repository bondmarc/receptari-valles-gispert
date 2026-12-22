import { describe, expect, it } from 'vitest'
import type { Ingredient, Unitat } from '../dades/tipus'
import { UNITATS_INICIALS } from '../dades/valorsInicials'
import { textQuantitat } from './quantitats'
import { recalcula } from './recalcul'

const GOT: Unitat = { id: 'got', nom: 'got', plural: 'gots', ordre: 9 }
const UNITATS = [...UNITATS_INICIALS, GOT]

const ingredient = (quantitat: number | null, unitatId: string | null): Ingredient => ({
  id: 'i',
  nom: 'x',
  quantitat,
  unitatId,
})

/** El que es llegeix a la fitxa. */
function text(
  quantitat: number | null,
  unitatId: string | null,
  de: number,
  a: number,
  unitats = UNITATS,
) {
  const [resultat] = recalcula([ingredient(quantitat, unitatId)], de, a, unitats)
  return textQuantitat(resultat, unitats)
}

describe('Recàlcul per persones', () => {
  it.each([
    // quantitat, unitat, de, a, resultat
    [500, 'g', 4, 12, '1,5 kg'],
    [750, 'g', 2, 4, '1,5 kg'],
    [1, 'kg', 4, 2, '500 g'],
    [1.5, 'kg', 6, 1, '250 g'],
    [250, 'ml', 2, 8, '1 L'],
    [1, 'l', 4, 1, '250 ml'],
    [1.5, 'l', 4, 8, '3 L'],
    [200, 'g', 1, 20, '4 kg'],
    [2, 'kg', 20, 1, '100 g'],
    [20, 'kg', 1, 20, '400 kg'],
  ])('%d %s, de %d a %d persones: %s', (quantitat, unitat, de, a, esperat) => {
    expect(text(quantitat, unitat, de, a)).toBe(esperat)
  })

  it.each([
    ['de 5 en 5 per sota de 100', 50, 4, 3, '40 g'], // 37,5
    ['de 5 en 5, la meitat puja', 70, 4, 3, '55 g'], // 52,5
    ['d’1 en 1 per sota de 20', 10, 4, 3, '8 g'], // 7,5
    ['19,5 passa a 20', 39, 2, 1, '20 g'],
    ['de 5 en 5 a partir de 20', 44, 2, 1, '20 g'], // 22
    ['just per sota de 100', 98, 2, 1, '50 g'], // 49
    ['99 passa a 100', 198, 2, 1, '100 g'],
    ['de 10 en 10 a partir de 100', 250, 4, 5, '310 g'], // 312,5
    ['de 10 en 10, la meitat puja', 210, 2, 1, '110 g'], // 105
    ['996 g passen a 1 kg', 498, 1, 2, '1 kg'],
    ['994 g es queden en grams', 497, 1, 2, '990 g'],
    ['més d’un kg també va de 10 en 10 g', 617, 1, 2, '1,23 kg'], // 1.234
  ])('arrodoneix els grams: %s', (_, quantitat, de, a, esperat) => {
    expect(text(quantitat, 'g', de, a)).toBe(esperat)
  })

  it.each([
    [10, 'g', 4, 1, '2,5 g'],
    [7, 'g', 4, 2, '3,5 g'],
    [1, 'g', 20, 1, '0,5 g'],
    [0.001, 'kg', 20, 1, '0,5 g'],
    [5, 'ml', 4, 1, '1,5 ml'], // 1,25
    [1, 'pessic', 20, 1, '0,5 pessic'],
    [1, null, 6, 1, '0,5'],
  ])('quantitats molt petites, mai zero: %d %s de %d a %d: %s', (q, unitat, de, a, esperat) => {
    expect(text(q, unitat, de, a)).toBe(esperat)
  })

  it.each([
    [3, null, 4, 2, '1,5'],
    [2, null, 4, 5, '2,5'],
    [1, 'cullerada', 3, 4, '1,5 cullerades'], // 1,33
    [1, 'cullerada', 5, 6, '1 cullerada'], // 1,2
    [2, 'cullerada', 4, 20, '10 cullerades'],
  ])('la resta va de mitja en mitja: %d %s de %d a %d: %s', (q, unitat, de, a, esperat) => {
    expect(text(q, unitat, de, a)).toBe(esperat)
  })

  it('les unitats personalitzades s’escalen però no es converteixen', () => {
    expect(text(100, 'got', 1, 20)).toBe('2.000 gots')
    expect(text(2, 'got', 4, 3)).toBe('1,5 gots')
  })

  it('els ingredients sense quantitat no canvien', () => {
    expect(text(null, null, 4, 20)).toBe('')
  })

  it('amb les persones originals, res no canvia ni s’arrodoneix', () => {
    const originals = [ingredient(1500, 'g'), ingredient(123, 'ml'), ingredient(0.25, null)]
    expect(recalcula(originals, 4, 4, UNITATS)).toEqual(originals)
  })

  it('no modifica la recepta original', () => {
    const original = Object.freeze(ingredient(500, 'g'))
    recalcula([original], 4, 12, UNITATS)
    expect(original).toEqual(ingredient(500, 'g'))
  })

  it('si s’ha esborrat l’altra unitat de la família, es queda amb la que hi ha', () => {
    const sense = (id: string) => UNITATS.filter((u) => u.id !== id)
    expect(text(500, 'g', 4, 12, sense('kg'))).toBe('1.500 g')
    expect(text(1, 'kg', 4, 1, sense('g'))).toBe('0,25 kg')
  })

  it('cap combinació de persones dona zero ni un error superior a mig pas', () => {
    for (let de = 1; de <= 20; de++)
      for (let a = 1; a <= 20; a++)
        for (const q of [1, 3, 7, 15, 40, 99, 100, 333, 1500]) {
          if (de === a) continue
          const [r] = recalcula([ingredient(q, 'g')], de, a, UNITATS)
          const grams = r.quantitat! * (r.unitatId === 'kg' ? 1000 : 1)
          const exacte = (q * a) / de
          const pas = exacte >= 100 ? 10 : exacte >= 20 ? 5 : exacte >= 5 ? 1 : 0.5
          expect(grams).toBeGreaterThan(0)
          expect(Math.abs(grams - exacte)).toBeLessThanOrEqual(exacte < 0.5 ? 0.5 : pas / 2 + 1e-6)
        }
  })
})
