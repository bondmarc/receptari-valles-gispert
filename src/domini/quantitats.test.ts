import { describe, expect, it } from 'vitest'
import { UNITATS_INICIALS } from '../dades/valorsInicials'
import { llegeixQuantitat, quantitatEditable, textQuantitat } from './quantitats'

describe('Lectura de quantitats', () => {
  it.each([
    ['200', 200],
    ['1,5', 1.5],
    ['1.5', 1.5],
    [' 0,25 ', 0.25],
    ['0.500', 0.5],
    ['1.500', 1500],
    ['1.500,5', 1500.5],
  ])('llegeix «%s» com a %d', (text, esperat) => {
    expect(llegeixQuantitat(text)).toBe(esperat)
  })

  it.each(['', '0', '0,0001', '-2', 'dos', '1,5,2', '1/2', '1e3'])('rebutja «%s»', (text) => {
    expect(llegeixQuantitat(text)).toBeNull()
  })

  it.each([200, 1.5, 1.234, 1500])('la casella torna a llegir igual el valor %d', (valor) => {
    expect(llegeixQuantitat(quantitatEditable(valor))).toBe(valor)
  })
})

describe('Text de la quantitat', () => {
  const text = (quantitat: number | null, unitatId: string | null) =>
    textQuantitat({ id: 'i', nom: 'x', quantitat, unitatId }, UNITATS_INICIALS)

  it('escriu el nombre en format català i la unitat en singular o plural', () => {
    expect(text(1500, 'g')).toBe('1.500 g')
    expect(text(1.5, 'kg')).toBe('1,5 kg')
    expect(text(1, 'cullerada')).toBe('1 cullerada')
    expect(text(2, 'cullerada')).toBe('2 cullerades')
  })

  it('admet ingredients sense unitat i sense quantitat', () => {
    expect(text(3, null)).toBe('3')
    expect(text(null, null)).toBe('')
  })
})
