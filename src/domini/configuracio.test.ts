import { describe, expect, it } from 'vitest'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from '../dades/valorsInicials'
import { comprovaCategoria, comprovaUnitat, textEnUs } from './configuracio'

describe('Noms de categoria', () => {
  it('neteja els espais sobrants', () => {
    expect(comprovaCategoria({ nom: '  Pa   i coques ' }, CATEGORIES_INICIALS).dades).toEqual({
      nom: 'Pa i coques',
    })
  })

  it.each(['', '   '])('rebutja el nom buit «%s»', (nom) => {
    expect(comprovaCategoria({ nom }, []).error).toMatch(/Escriu el nom/)
  })

  it.each(['Carn', 'CARN', ' carn ', 'pasta/ARRÒS', 'Pasta/Arro\u0300s'])(
    'rebutja «%s» perquè ja hi és',
    (nom) => {
      expect(comprovaCategoria({ nom }, CATEGORIES_INICIALS).error).toMatch(/Ja hi ha/)
    },
  )
})

describe("Noms d'unitat", () => {
  it('admet el plural opcional i no en desa un que no aporta res', () => {
    expect(comprovaUnitat({ nom: 'got', plural: ' gots ' }, UNITATS_INICIALS).dades).toEqual({
      nom: 'got',
      plural: 'gots',
    })
    expect(comprovaUnitat({ nom: 'dl', plural: 'dl' }, UNITATS_INICIALS).dades).toEqual({
      nom: 'dl',
    })
    expect(comprovaUnitat({ nom: 'dl', plural: '' }, UNITATS_INICIALS).dades).toEqual({
      nom: 'dl',
    })
  })

  it('rebutja un nom o un plural que ja fa servir una altra unitat', () => {
    expect(comprovaUnitat({ nom: 'KG' }, UNITATS_INICIALS).error).toMatch(/«kg»/)
    expect(comprovaUnitat({ nom: 'Cullerades' }, UNITATS_INICIALS).error).toMatch(/«cullerada»/)
    expect(comprovaUnitat({ nom: 'pes', plural: 'pessics' }, UNITATS_INICIALS).error).toMatch(
      /«pessic»/,
    )
    expect(comprovaUnitat({ nom: ' ' }, UNITATS_INICIALS).error).toMatch(/Escriu el nom/)
  })
})

it('diu quantes receptes fan servir un element, en singular o plural', () => {
  expect(textEnUs(1)).toBe('No es pot esborrar: la fa servir 1 recepta.')
  expect(textEnUs(3)).toBe('No es pot esborrar: la fan servir 3 receptes.')
})
