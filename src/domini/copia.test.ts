import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Origen } from '../dades/receptesLocals'
import type { DadesRecepta, Recepta } from '../dades/tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from '../dades/valorsInicials'
import { creaNuvol, jpeg, textJpeg, type Dispositiu } from '../test/nuvol'
import { avisCopia, creaCopia, obreCopia } from './copia'
import { importaReceptes, mateixContingut } from './importa'
import { crc32, creaZip, llegeixZip } from './zip'

const PA: DadesRecepta = {
  titol: 'Pa',
  categoriaId: 'altres',
  persones: 2,
  dificultat: 1,
  ingredients: [{ id: 'i', nom: 'Farina', quantitat: 500, unitatId: 'g' }],
  passos: [{ id: 'p', text: 'Pastar' }],
}
const foto = { id: 'f', miniaturaId: 'm' }
const FOTOS = new Map([
  ['f', jpeg('gran')],
  ['m', jpeg('petita')],
])

let nuvol: ReturnType<typeof creaNuvol>
let admin: Dispositiu

beforeEach(async () => {
  nuvol = creaNuvol()
  admin = await nuvol.administrador()
})

describe('Fitxer ZIP', () => {
  it("recupera els fitxers tal com eren i detecta si s'han fet malbé", async () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const zip = await creaZip(
      [
        { nom: 'à.txt', contingut: new Blob(['hola']) },
        { nom: 'buit', contingut: new Blob([]) },
      ],
      new Date(),
    )
    const { noms, obre } = await llegeixZip(zip)
    expect(noms).toEqual(['à.txt', 'buit'])
    expect(await (await obre('à.txt'))?.text()).toBe('hola')
    expect((await obre('buit'))?.size).toBe(0)
    expect(await obre('cap')).toBeUndefined()

    const bytes = new Uint8Array(await zip.arrayBuffer())
    bytes[30 + new TextEncoder().encode('à.txt').length] ^= 1
    await expect((await llegeixZip(new Blob([bytes]))).obre('à.txt')).rejects.toThrow('malmès')
  })
})

describe('Còpia de seguretat', () => {
  it('recupera una recepta esborrada, amb la foto, la data i de qui era', async () => {
    const { repositori: marta } = await nuvol.usuari(admin, 'Marta', 'autor')
    const { id, creadaEl, autorId } = await marta.creaRecepta({ ...PA, foto }, FOTOS)
    await admin.sincronitza()
    const { nom, fitxer, receptes, fotosPerdudes } = await creaCopia(
      admin,
      new Date(2026, 11, 5, 9),
    )
    expect({ nom, receptes, fotosPerdudes }).toEqual({
      nom: 'receptari-2026-12-05.zip',
      receptes: 1,
      fotosPerdudes: 0,
    })
    await admin.esborraRecepta(id)
    expect(nuvol.fotos.size).toBe(0)

    const copia = await obreCopia(fitxer)
    await importaReceptes(admin, copia, copia.origen.receptes)
    expect(await admin.obteRecepta(id)).toMatchObject({ ...PA, foto, creadaEl, autorId })
    await marta.sincronitza()
    expect(await textJpeg(await marta.obteFoto('f'))).toBe('gran')
  })

  it('ho recupera tot en un receptari nou, amb les categories i unitats pròpies', async () => {
    await admin.creaCategoria({ nom: 'Pa i coques' })
    await admin.creaUnitat({ nom: 'got', plural: 'gots' })
    const categoriaId = (await admin.llistaCategories()).at(-1)!.id
    const unitatId = (await admin.llistaUnitats()).at(-1)!.id
    await nuvol.usuari(admin, 'Marta', 'autor')
    const ingredients = [{ id: 'i', nom: 'Aigua', quantitat: 2, unitatId }]
    await admin.creaRecepta({ ...PA, categoriaId, ingredients, foto }, FOTOS)
    const { fitxer } = await creaCopia(admin)

    const nou = await creaNuvol().administrador()
    const copia = await obreCopia(fitxer)
    await importaReceptes(nou, copia, copia.origen.receptes)
    const [recepta] = await nou.llistaReceptes()
    expect((await nou.llistaCategories()).at(-1)).toMatchObject({
      id: recepta.categoriaId,
      nom: 'Pa i coques',
    })
    expect((await nou.llistaUnitats()).at(-1)).toMatchObject({
      id: recepta.ingredients[0].unitatId,
      plural: 'gots',
    })
    expect(await textJpeg(await nou.obteFoto('f'))).toBe('gran')
  })

  it("fa tornar enrere una recepta canviada, encara que s'hagi canviat el nom de la categoria", async () => {
    const { id } = await admin.creaRecepta(PA)
    const copia = await obreCopia((await creaCopia(admin)).fitxer)
    await admin.actualitzaRecepta(id, { ...PA, titol: 'Espatllada' })
    await admin.actualitzaCategoria('altres', { nom: 'Diversos' })
    await importaReceptes(admin, copia, copia.origen.receptes)
    expect(await admin.obteRecepta(id)).toMatchObject(PA)
    expect(await admin.llistaCategories()).toHaveLength(8)
  })

  it('la còpia no porta cap codi ni cap empremta', async () => {
    const { codi } = await nuvol.usuari(admin, 'Marta', 'autor')
    const { obre } = await llegeixZip((await creaCopia(admin)).fitxer)
    const text = await (await obre('receptari.json'))!.text()
    expect(text).toContain('Marta')
    expect(text).not.toContain(codi)
    expect(text).not.toContain('empremta')
  })

  it('rebutja un fitxer que no és una còpia', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const altreZip = await creaZip([{ nom: 'x', contingut: new Blob(['x']) }], new Date())
    for (const fitxer of [new Blob(['hola']), new Blob([]), altreZip])
      await expect(obreCopia(fitxer)).rejects.toThrow('no és una còpia de seguretat')
    vi.restoreAllMocks()
  })

  it("avisa si no se n'ha fet cap o si fa més d'un mes", () => {
    const ara = Date.parse('2026-12-22T10:00:00Z')
    expect(avisCopia(null, 0, ara)).toBeNull()
    expect(avisCopia(null, 1, ara)).toMatch(/Encara no/)
    expect(avisCopia('2026-12-01T10:00:00Z', 1, ara)).toBeNull()
    expect(avisCopia('2026-11-20T10:00:00Z', 1, ara)).toMatch(/més d'un mes/)
  })
})

describe('Receptes que només eren en un dispositiu', () => {
  const local = (id: string, canvis: Partial<Recepta> = {}): Recepta => ({
    ...PA,
    id,
    creadaEl: '2026-12-01T10:00:00.000Z',
    modificadaEl: '2026-12-02T10:00:00.000Z',
    ...canvis,
  })
  const origen = (receptes: Recepta[], canvis: Partial<Origen> = {}): Origen => ({
    receptes,
    categories: CATEGORIES_INICIALS,
    unitats: UNITATS_INICIALS,
    obteFoto: async (id) => FOTOS.get(id),
    ...canvis,
  })
  const puja = (repositori: Dispositiu, locals: Origen) =>
    importaReceptes(repositori, { origen: locals, esCopia: false }, locals.receptes)

  it('es pugen amb la foto i la data original, i queden a nom de qui les puja', async () => {
    const { repositori: marta } = await nuvol.usuari(admin, 'Marta', 'autor')
    await puja(marta, origen([local('r', { foto })]))
    expect(await marta.obteRecepta('r')).toMatchObject({
      creadaEl: '2026-12-01T10:00:00.000Z',
      autorId: marta.situacio().jo!.id,
      foto,
    })
    expect(nuvol.fotos.size).toBe(2)
  })

  it("una categoria reaprofitada per a una altra cosa no es confon amb l'original", async () => {
    const categories = [{ id: 'carn', nom: 'Berenars', ordre: 1 }]
    await puja(admin, origen([local('r', { categoriaId: 'carn' })], { categories }))
    const { categoriaId } = (await admin.obteRecepta('r'))!
    const compartides = await admin.llistaCategories()
    expect(compartides.find((c) => c.id === categoriaId)?.nom).toBe('Berenars')
    expect(compartides.find((c) => c.id === 'carn')?.nom).toBe('Carn')
  })

  it('una unitat amb un altre nom però la mateixa conversió és la mateixa', async () => {
    const unitats = [{ ...UNITATS_INICIALS[0], nom: 'grams' }]
    await puja(admin, origen([local('r')], { unitats }))
    expect((await admin.obteRecepta('r'))?.ingredients[0].unitatId).toBe('g')
    expect(await admin.llistaUnitats()).toHaveLength(8)
  })

  it("si falta una categoria i no és l'administrador, ho explica i no desa res", async () => {
    const { repositori: marta } = await nuvol.usuari(admin, 'Marta', 'editor')
    const categories = [{ id: 'pa', nom: 'Pa', ordre: 1 }]
    await expect(
      puja(marta, origen([local('r', { categoriaId: 'pa' })], { categories })),
    ).rejects.toThrow('no té la categoria «Pa»')
    expect(await marta.llistaReceptes()).toEqual([])
  })

  it('si la foto no es pot llegir, puja la recepta sense foto i ho diu', async () => {
    const locals = origen([local('r', { foto })], { obteFoto: async () => undefined })
    expect(await puja(admin, locals)).toEqual({ senseFoto: 1 })
    expect(await admin.obteRecepta('r')).not.toHaveProperty('foto')
  })

  it('reparteix les fotos en enviaments que Vercel pugui acceptar', async () => {
    const mides: number[] = []
    const espia = nuvol.dispositiu(admin.nomBase, (adreca, opcions) => {
      mides.push(String(opcions.body).length)
      return nuvol.envia(adreca, opcions)
    })
    const gran = jpeg('x'.repeat(900_000))
    const receptes = Array.from({ length: 6 }, (_, n) =>
      local(`r${n}`, { foto: { id: `f${n}`, miniaturaId: `m${n}` } }),
    )
    const progres: number[] = []
    await importaReceptes(
      espia,
      {
        origen: origen(receptes, {
          obteFoto: async (id) => (id.startsWith('f') ? gran : jpeg('m')),
        }),
        esCopia: false,
      },
      receptes,
      (fetes) => progres.push(fetes),
    )
    expect(progres).toEqual([2, 4, 6])
    expect(Math.max(...mides)).toBeLessThan(4_000_000)
    expect(nuvol.fotos.size).toBe(12)
  })

  it('compara el contingut sense mirar dates ni identificadors interns', () => {
    const passos = [{ id: 'un-altre', text: 'Pastar' }]
    expect(mateixContingut(local('r'), local('r', { passos, versio: 9 }))).toBe(true)
    expect(mateixContingut(local('r'), local('r', { persones: 3 }))).toBe(false)
    expect(mateixContingut(local('r'), local('r', { tipologia: 'normal' }))).toBe(true)
    expect(mateixContingut(local('r'), local('r', { tipologia: 'airfryer' }))).toBe(false)
  })

  it("una recepta d'Airfryer torna de la còpia amb els ajustos", async () => {
    const airfryer = { temperatura: 180, minuts: 15, meitat: 'girar', programa: 'forn' } as const
    const passos = [{ id: 'p', text: 'Pastar', airfryer }]
    const recepta = local('r', { tipologia: 'airfryer', passos })
    await puja(admin, origen([recepta]))
    const copia = await obreCopia((await creaCopia(admin)).fitxer)
    await admin.esborraRecepta('r')
    await importaReceptes(admin, copia, copia.origen.receptes)
    expect((await admin.obteRecepta('r'))?.passos[0].airfryer).toEqual(airfryer)
    expect(mateixContingut(recepta, local('r', { tipologia: 'airfryer' }))).toBe(false)
  })

  it('una recepta de Thermomix torna de la còpia amb els ajustos', async () => {
    const thermomix = { velocitat: 'cullera', segons: 90, girInvers: true } as const
    const recepta = local('r', {
      tipologia: 'thermomix',
      passos: [{ id: 'p', text: 'Pastar', thermomix }],
    })
    await puja(admin, origen([recepta]))
    const { fitxer } = await creaCopia(admin)
    await admin.esborraRecepta('r')
    const copia = await obreCopia(fitxer)
    await importaReceptes(admin, copia, copia.origen.receptes)
    const tornada = await admin.obteRecepta('r')
    expect(tornada?.tipologia).toBe('thermomix')
    expect(tornada?.passos[0].thermomix).toEqual(thermomix)
    expect(mateixContingut(recepta, local('r', { tipologia: 'thermomix' }))).toBe(false)
  })
})
