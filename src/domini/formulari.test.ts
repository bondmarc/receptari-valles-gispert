import { describe, expect, it } from 'vitest'
import {
  filaBuida,
  formulariBuit,
  formulariDeRecepta,
  mou,
  validaFormulari,
  type Formulari,
} from './formulari'

const minim = (canvis: Partial<Formulari> = {}): Formulari => ({
  ...formulariBuit(),
  titol: 'Sopa',
  categoriaId: 'sopa',
  dificultat: 2,
  ...canvis,
})

describe('Validació del formulari', () => {
  it('demana títol, categoria i dificultat', () => {
    const { errors } = validaFormulari({ ...formulariBuit(), titol: '   ' })
    expect(Object.keys(errors ?? {})).toEqual(['titol', 'categoria', 'dificultat'])
  })

  it.each([0, 21, 2.5])('no accepta %d persones', (persones) => {
    expect(validaFormulari(minim({ persones })).errors).toHaveProperty('persones')
  })

  it.each([0, 6])('no accepta una dificultat de %d', (dificultat) => {
    expect(validaFormulari(minim({ dificultat })).errors).toHaveProperty('dificultat')
  })

  it('ignora les files i els passos en blanc', () => {
    expect(validaFormulari(minim()).dades).toMatchObject({ ingredients: [], passos: [] })
  })

  it('accepta un ingredient sense quantitat i descarta el que hi hagués escrit abans', () => {
    const fila = {
      ...filaBuida(),
      nom: ' Sal ',
      quantitat: 'abc',
      unitatId: 'g',
      senseQuantitat: true,
    }
    expect(validaFormulari(minim({ ingredients: [fila] })).dades?.ingredients).toEqual([
      { id: fila.id, nom: 'Sal', quantitat: null, unitatId: null },
    ])
  })

  it('demana quantitat si no està marcat «Sense quantitat», i nom si només hi ha quantitat', () => {
    const senseRes = { ...filaBuida(), nom: 'Farina' }
    const senseNom = { ...filaBuida(), quantitat: '200' }
    const { errors } = validaFormulari(minim({ ingredients: [senseRes, senseNom] }))
    expect(Object.keys(errors ?? {})).toEqual([
      `ingredient-quantitat-${senseRes.id}`,
      `ingredient-nom-${senseNom.id}`,
    ])
  })

  it('conserva un pas que només té foto', () => {
    const passos = [{ id: 'p', text: ' ', fotoId: 'f' }]
    expect(validaFormulari(minim({ passos })).dades?.passos).toEqual([
      { id: 'p', text: '', fotoId: 'f' },
    ])
  })

  it('una recepta desada passa pel formulari sense canviar', () => {
    const dades = {
      titol: 'Pa',
      categoriaId: 'altres',
      persones: 4,
      dificultat: 3,
      ingredients: [
        { id: 'a', nom: 'Farina', quantitat: 1.5, unitatId: 'kg' },
        { id: 'b', nom: 'Ous', quantitat: 2, unitatId: null },
        { id: 'c', nom: 'Sal', quantitat: null, unitatId: null },
      ],
      passos: [
        { id: 'p', text: 'Pastar', fotoId: 'f1' },
        { id: 'q', text: 'Coure' },
      ],
      foto: { id: 'f2', miniaturaId: 'f3' },
    }
    expect(validaFormulari(formulariDeRecepta(dades)).dades).toEqual(dades)
  })
})

describe('Reordenació', () => {
  it('mou amunt i avall, i no fa res als extrems', () => {
    const llista = ['a', 'b', 'c']
    expect(mou(llista, 1, -1)).toEqual(['b', 'a', 'c'])
    expect(mou(llista, 1, 1)).toEqual(['a', 'c', 'b'])
    expect(mou(llista, 0, -1)).toEqual(llista)
    expect(mou(llista, 2, 1)).toEqual(llista)
  })
})
