import { describe, expect, it } from 'vitest'
import type { DadesRecepta } from '../dades/tipus'
import {
  filaBuida,
  formulariBuit,
  formulariDeRecepta,
  mou,
  pasBuit,
  validaFormulari,
  type Formulari,
  type FormulariAirfryer,
  type FormulariThermomix,
} from './formulari'

const minim = (canvis: Partial<Formulari> = {}): Formulari => ({
  ...formulariBuit(),
  tipologia: 'normal',
  titol: 'Sopa',
  categoriaId: 'sopa',
  dificultat: 2,
  ...canvis,
})

describe('Validació del formulari', () => {
  it('demana tipus de recepta, títol, categoria i dificultat', () => {
    const { errors } = validaFormulari({ ...formulariBuit(), titol: '   ' })
    expect(Object.keys(errors ?? {})).toEqual(['tipologia', 'titol', 'categoria', 'dificultat'])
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

  it('una recepta desada passa pel formulari sense canviar', () => {
    const dades: DadesRecepta = {
      tipologia: 'thermomix',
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
        { id: 'p', text: 'Pastar' },
        {
          id: 'q',
          text: 'Coure',
          thermomix: { velocitat: 'cullera', segons: 90, temperatura: 'varoma', girInvers: true },
        },
        { id: 'r', text: 'Triturar', thermomix: { velocitat: 10, segons: 30 } },
        { id: 's', text: 'Escalfar', thermomix: { segons: 5940, temperatura: 37 } },
      ],
      foto: { id: 'f2', miniaturaId: 'f3' },
    }
    expect(validaFormulari(formulariDeRecepta(dades)).dades).toEqual(dades)
  })
})

describe('Ajustos de Thermomix', () => {
  const pas = (thermomix: Partial<FormulariThermomix>, text = 'Sofregir') => {
    const buit = pasBuit()
    return { ...buit, text, thermomix: { ...buit.thermomix, ...thermomix } }
  }

  it("una recepta sense tipus s'edita com a normal", () => {
    const { dades } = validaFormulari(minim())
    expect(formulariDeRecepta({ ...dades!, tipologia: undefined }).tipologia).toBe('normal')
  })

  it.each(['normal', 'airfryer'] as const)('no es desen en una recepta %s', (tipologia) => {
    const passos = [pas({ velocitat: '3', minuts: 'x' }), pas({ girInvers: true }, '')]
    expect(validaFormulari(minim({ tipologia, passos })).dades?.passos).toEqual([
      { id: passos[0].id, text: 'Sofregir' },
    ])
  })

  it.each([
    { minuts: '100' },
    { segons: '60' },
    { minuts: '1,5' },
    { minuts: '-1' },
    { segons: 'x' },
  ])('no accepta el temps %j', (temps) => {
    const passos = [pas(temps)]
    expect(validaFormulari(minim({ tipologia: 'thermomix', passos })).errors).toHaveProperty(
      `pas-temps-${passos[0].id}`,
    )
  })

  it('demana el text si el pas només porta ajustos, i ignora els passos en blanc', () => {
    const passos = [pas({ velocitat: '1' }, ' '), pasBuit()]
    const { errors } = validaFormulari(minim({ tipologia: 'thermomix', passos }))
    expect(Object.keys(errors ?? {})).toEqual([`pas-${passos[0].id}`])
  })
})

describe("Ajustos d'Airfryer", () => {
  const recepta = (airfryer: Partial<FormulariAirfryer>) => {
    const buit = pasBuit()
    const pas = { ...buit, text: 'Coure', airfryer: { ...buit.airfryer, ...airfryer } }
    return { id: pas.id, formulari: minim({ tipologia: 'airfryer', passos: [pas] }) }
  }

  it('es desen només els indicats i passen pel formulari sense canviar', () => {
    const { id, formulari } = recepta({
      temperatura: '240',
      minuts: '1440',
      meitat: 'girar',
      preescalfar: true,
      programa: 'deshidratar',
    })
    const { dades } = validaFormulari(formulari)
    const airfryer = {
      temperatura: 240,
      minuts: 1440,
      meitat: 'girar',
      preescalfar: true,
      programa: 'deshidratar',
    }
    expect(dades?.passos).toEqual([{ id, text: 'Coure', airfryer }])
    expect(validaFormulari(formulariDeRecepta(dades!)).dades).toEqual(dades)
    const curta = recepta({ temperatura: '180' })
    expect(validaFormulari(curta.formulari).dades?.passos[0].airfryer).toEqual({ temperatura: 180 })
    expect(validaFormulari(recepta({}).formulari).dades?.passos[0]).not.toHaveProperty('airfryer')
  })

  it.each(['1441', '1,5', '-1', 'x'])('no accepta %s minuts', (minuts) => {
    const { id, formulari } = recepta({ minuts })
    expect(validaFormulari(formulari).errors).toHaveProperty(`pas-temps-${id}`)
  })

  it('no es desen si la recepta passa a ser de Thermomix', () => {
    const { formulari } = recepta({ temperatura: '180' })
    const { dades } = validaFormulari({ ...formulari, tipologia: 'thermomix' })
    expect(dades?.passos[0]).not.toHaveProperty('airfryer')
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
