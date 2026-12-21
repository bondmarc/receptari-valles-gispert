import { describe, expect, it } from 'vitest'
import { midaReduida } from './imatges'

describe('Mida de les fotos', () => {
  it('redueix el costat llarg i manté la proporció, en horitzontal i en vertical', () => {
    expect(midaReduida(4000, 3000, 1200)).toEqual([1200, 900])
    expect(midaReduida(3000, 4000, 600)).toEqual([450, 600])
  })

  it('no amplia una foto petita', () => {
    expect(midaReduida(300, 200, 1200)).toEqual([300, 200])
  })

  it('una imatge molt allargada no es queda sense píxels', () => {
    expect(midaReduida(10000, 2, 600)).toEqual([600, 1])
  })
})
