import { describe, expect, it } from 'vitest'
import type { Recepta } from '../dades/tipus'
import { FILTRE_BUIT, filtraReceptes, type Filtre } from './cerca'

const recepta = (titol: string, categoriaId: string, ...noms: string[]): Recepta => ({
  id: titol,
  titol,
  categoriaId,
  persones: 4,
  dificultat: 1,
  ingredients: noms.map((nom) => ({ id: nom, nom, quantitat: null, unitatId: null })),
  passos: [{ id: 'p', text: 'Bullir amb llorer' }],
  creadaEl: '',
  modificadaEl: '',
})

const RECEPTES = [
  recepta('Amanida de col·liflor', 'amanida', 'Col·liflor', "Oli d'oliva"),
  recepta('Esqueixada', 'peix', 'Bacallà', 'Tomàquet'),
  recepta('Pa amb tomàquet', 'altres', 'Pa', 'Alls'),
  recepta('Truita', 'altres', 'Ous', 'Patates'),
]
const troba = (text: string, ...categories: string[]) =>
  filtraReceptes(RECEPTES, { text, tipologies: [], categories }).map((r) => r.titol)

describe('Cerca de receptes', () => {
  it('sense filtre, o només amb espais i signes, surten totes en el mateix ordre', () => {
    expect(troba('')).toEqual(RECEPTES.map((r) => r.titol))
    expect(troba('  - ')).toHaveLength(4)
  })

  it.each(['bacallà', 'BACALLA', 'bacallá', ' Bacalla\u0300 ', 'baca'])(
    'troba un ingredient escrivint «%s»',
    (text) => expect(troba(text)).toEqual(['Esqueixada']),
  )

  it('busca al títol i als ingredients, però no als passos', () => {
    expect(troba('tomaquet')).toEqual(['Esqueixada', 'Pa amb tomàquet'])
    expect(troba('llorer')).toEqual([])
  })

  it.each(['col·liflor', 'colliflor', 'col.liflor', 'COL·LI', 'oliva', "d'oliva"])(
    'entén la ela geminada i els apòstrofs: «%s»',
    (text) => expect(troba(text)).toEqual(['Amanida de col·liflor']),
  )

  it('amb més d’una paraula, hi han de ser totes, en qualsevol ordre', () => {
    expect(troba('tomaquet all')).toEqual(['Pa amb tomàquet'])
    expect(troba('patates bacalla')).toEqual([])
  })

  it('només mira el començament de les paraules', () => {
    expect(troba('all')).toEqual(['Pa amb tomàquet'])
  })

  it('filtra per una o més categories i ho combina amb el text', () => {
    expect(troba('', 'peix')).toEqual(['Esqueixada'])
    expect(troba('', 'peix', 'amanida')).toEqual(['Amanida de col·liflor', 'Esqueixada'])
    expect(troba('tomaquet', 'altres')).toEqual(['Pa amb tomàquet'])
    expect(troba('tomaquet', 'amanida')).toEqual([])
  })

  it('filtra per tipus de recepta, i les que no en porten són normals', () => {
    const receptes: Recepta[] = [
      RECEPTES[0],
      { ...RECEPTES[1], tipologia: 'thermomix' },
      { ...RECEPTES[2], tipologia: 'airfryer' },
      { ...RECEPTES[3], tipologia: 'normal' },
    ]
    const titols = (canvis: Partial<Filtre>) =>
      filtraReceptes(receptes, { ...FILTRE_BUIT, ...canvis }).map((r) => r.titol)
    expect(titols({ tipologies: ['normal'] })).toEqual(['Amanida de col·liflor', 'Truita'])
    expect(titols({ tipologies: ['thermomix', 'airfryer'] })).toEqual([
      'Esqueixada',
      'Pa amb tomàquet',
    ])
    expect(titols({ tipologies: ['airfryer'], categories: ['altres'], text: 'pa' })).toEqual([
      'Pa amb tomàquet',
    ])
    expect(titols({ tipologies: ['thermomix'], categories: ['altres'] })).toEqual([])
  })
})
