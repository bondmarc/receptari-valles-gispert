import { beforeEach, describe, expect, it } from 'vitest'
import { ErrorDades, type Repositori } from './repositori'
import { creaRepositoriIndexedDB } from './repositoriIndexedDB'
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

const nomsCategories = async () => (await repositori.llistaCategories()).map((c) => c.nom)
const unitatAmbNom = async (nom: string) => {
  const unitat = (await repositori.llistaUnitats()).find((u) => u.nom === nom)
  if (!unitat) throw new Error(`No hi ha la unitat ${nom}`)
  return unitat
}

describe('Configuració de categories', () => {
  it('afegeix una categoria al final i es pot fer servir en una recepta', async () => {
    await repositori.creaCategoria({ nom: ' Pa ' })
    const nova = (await repositori.llistaCategories()).at(-1)!
    expect(nova.nom).toBe('Pa')
    const recepta = await repositori.creaRecepta({ ...TRUITA, categoriaId: nova.id })
    expect(recepta.categoriaId).toBe(nova.id)
  })

  it('canvia el nom sense tocar les receptes que la fan servir', async () => {
    const recepta = await repositori.creaRecepta(TRUITA)
    await repositori.actualitzaCategoria('altres', { nom: 'Diversos' })
    expect(await repositori.obteRecepta(recepta.id)).toEqual(recepta)
    expect((await repositori.llistaCategories()).at(-1)).toMatchObject({
      id: 'altres',
      nom: 'Diversos',
    })
  })

  it('deixa canviar només les majúscules del mateix nom, però no repetir-ne un altre', async () => {
    await repositori.actualitzaCategoria('carn', { nom: 'CARN' })
    await expect(repositori.actualitzaCategoria('peix', { nom: 'carn' })).rejects.toThrow(
      'Ja hi ha la categoria «CARN»',
    )
    await expect(repositori.creaCategoria({ nom: 'peix' })).rejects.toThrow(ErrorDades)
    await expect(repositori.creaCategoria({ nom: '' })).rejects.toThrow(ErrorDades)
    expect((await nomsCategories()).slice(0, 2)).toEqual(['CARN', 'Peix'])
    expect(await nomsCategories()).toHaveLength(8)
  })

  it("mou les categories i conserva l'ordre en tornar a obrir la base de dades", async () => {
    await repositori.mouCategoria('peix', -1)
    await repositori.mouCategoria('peix', -1)
    await repositori.mouCategoria('carn', 1)
    repositori = creaRepositoriIndexedDB(nomBase)
    expect((await nomsCategories()).slice(0, 3)).toEqual(['Peix', 'Sopa', 'Carn'])
    expect(await nomsCategories()).toHaveLength(8)
  })

  it('no esborra una categoria en ús i diu quantes receptes la fan servir', async () => {
    const recepta = await repositori.creaRecepta(TRUITA)
    await repositori.creaRecepta(TRUITA)
    await expect(repositori.esborraCategoria('altres')).rejects.toThrow('la fan servir 2 receptes')
    expect(await nomsCategories()).toContain('Altres')
    await repositori.esborraRecepta(recepta.id)
    await expect(repositori.esborraCategoria('altres')).rejects.toThrow('la fa servir 1 recepta')
  })

  it('esborra les que no es fan servir, però en deixa sempre una', async () => {
    const categories = await repositori.llistaCategories()
    for (const { id } of categories.slice(1)) await repositori.esborraCategoria(id)
    await expect(repositori.esborraCategoria('carn')).rejects.toThrow('almenys una')
    expect(await nomsCategories()).toEqual(['Carn'])
  })

  it('no desa una recepta amb una categoria o una unitat esborrades', async () => {
    const recepta = await repositori.creaRecepta(TRUITA)
    await repositori.esborraCategoria('sopa')
    await repositori.esborraUnitat('pessic')
    const ambPessic = {
      ...TRUITA,
      ingredients: [{ id: 'i', nom: 'Sal', quantitat: 1, unitatId: 'pessic' }],
    }
    await expect(repositori.creaRecepta({ ...TRUITA, categoriaId: 'sopa' })).rejects.toThrow(
      'La categoria triada',
    )
    await expect(repositori.actualitzaRecepta(recepta.id, ambPessic)).rejects.toThrow('«Sal»')
    expect(await repositori.llistaReceptes()).toEqual([recepta])
  })
})

describe("Configuració d'unitats", () => {
  it('una unitat nova no porta conversió, encara que es digui com una que en tenia', async () => {
    await repositori.creaUnitat({ nom: 'got', plural: 'gots' })
    expect(await unitatAmbNom('got')).not.toHaveProperty('conversio')
    await repositori.esborraUnitat('kg')
    await repositori.creaUnitat({ nom: 'kg' })
    expect(await unitatAmbNom('kg')).not.toHaveProperty('conversio')
  })

  it('canviar el nom conserva la conversió', async () => {
    await repositori.actualitzaUnitat('g', { nom: 'gram', plural: 'grams' })
    expect(await unitatAmbNom('gram')).toMatchObject({
      id: 'g',
      plural: 'grams',
      conversio: { familia: 'massa', factor: 1 },
    })
  })

  it('es pot treure el plural', async () => {
    await repositori.actualitzaUnitat('cullerada', { nom: 'cs', plural: '' })
    expect((await unitatAmbNom('cs')).plural).toBeUndefined()
  })

  it('no esborra una unitat en ús; compta receptes i no ingredients', async () => {
    const pessic = { nom: 'Sal', quantitat: 1, unitatId: 'pessic' }
    await repositori.creaRecepta({
      ...TRUITA,
      ingredients: [
        { id: 'a', ...pessic },
        { id: 'b', ...pessic },
      ],
    })
    await expect(repositori.esborraUnitat('pessic')).rejects.toThrow('la fa servir 1 recepta')
    await repositori.esborraUnitat('cullerada')
    expect((await repositori.llistaUnitats()).map((u) => u.id)).not.toContain('cullerada')
    expect(await unitatAmbNom('pessic')).toBeDefined()
  })
})

const jpeg = (text: string) => new Blob([text], { type: 'image/jpeg' })
const textFoto = async (id: string) => (await repositori.obteFoto(id))?.text()

/** Truita amb foto del plat, més la miniatura. */
const AMB_FOTOS: DadesRecepta = {
  ...TRUITA,
  foto: { id: 'f-plat', miniaturaId: 'f-mini' },
}
const FOTOS = new Map([
  ['f-plat', jpeg('plat')],
  ['f-mini', jpeg('mini')],
])

/** Totes les fotos que ocupen espai al dispositiu, es facin servir o no. */
async function fotosDesades(): Promise<IDBValidKey[]> {
  return new Promise((resol, rebutja) => {
    const obertura = indexedDB.open(nomBase)
    obertura.onerror = () => rebutja(obertura.error)
    obertura.onsuccess = () => {
      const base = obertura.result
      const claus = base.transaction('fotos').objectStore('fotos').getAllKeys()
      claus.onsuccess = () => {
        base.close()
        resol(claus.result)
      }
    }
  })
}

describe('Fotos', () => {
  it('desa les fotos amb la recepta i les conserva en tornar a obrir la base de dades', async () => {
    const { id } = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    repositori = creaRepositoriIndexedDB(nomBase)
    expect(await repositori.obteRecepta(id)).toMatchObject(AMB_FOTOS)
    expect(await textFoto('f-plat')).toBe('plat')
    expect(await textFoto('f-mini')).toBe('mini')
    expect((await repositori.obteFoto('f-plat'))?.type).toBe('image/jpeg')
    expect(await repositori.obteFoto('cap')).toBeUndefined()
  })

  it('no desa les fotos noves que la recepta ja no fa servir', async () => {
    await repositori.creaRecepta(AMB_FOTOS, new Map([...FOTOS, ['descartada', jpeg('x')]]))
    expect(await fotosDesades()).toEqual(['f-mini', 'f-plat'])
  })

  it("en canviar o treure una foto, esborra l'anterior i conserva la resta", async () => {
    const { id } = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    await repositori.actualitzaRecepta(
      id,
      { ...TRUITA, foto: { id: 'f-nova', miniaturaId: 'f-mini' } },
      new Map([['f-nova', jpeg('nova')]]),
    )
    expect(await fotosDesades()).toEqual(['f-mini', 'f-nova'])

    await repositori.actualitzaRecepta(id, TRUITA)
    expect(await repositori.obteRecepta(id)).not.toHaveProperty('foto')
    expect(await fotosDesades()).toEqual([])
  })

  it('esborrar una recepta esborra les seves fotos i no les de les altres', async () => {
    const { id } = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    await repositori.creaRecepta(
      { ...TRUITA, foto: { id: 'a', miniaturaId: 'b' } },
      new Map([
        ['a', jpeg('a')],
        ['b', jpeg('b')],
      ]),
    )
    await repositori.esborraRecepta(id)
    expect(await fotosDesades()).toEqual(['a', 'b'])
  })

  it('no desa res si falta alguna foto', async () => {
    await expect(repositori.creaRecepta(AMB_FOTOS)).rejects.toThrow(ErrorDades)
    const recepta = await repositori.creaRecepta(TRUITA)
    await expect(
      repositori.actualitzaRecepta(recepta.id, AMB_FOTOS, new Map([['f-plat', jpeg('plat')]])),
    ).rejects.toThrow('Alguna foto')
    expect(await repositori.llistaReceptes()).toEqual([recepta])
    expect(await fotosDesades()).toEqual([])
  })
})

describe('Pas de versions anteriors', () => {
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
    'des de la fase %d, conserva receptes i configuració i ja admet fotos',
    async (versio) => {
      await creaBaseAntiga(versio)
      expect(await repositori.llistaReceptes()).toEqual([recepta])
      expect(await repositori.llistaCategories()).toEqual([...CATEGORIES_INICIALS, pa])
      expect(await repositori.llistaUnitats()).toEqual(UNITATS_INICIALS)

      await repositori.actualitzaRecepta('r1', AMB_FOTOS, FOTOS)
      expect(await textFoto('f-plat')).toBe('plat')
      expect((await repositori.obteRecepta('r1'))?.creadaEl).toBe('2026-12-01')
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

    expect(await repositori.obteRecepta('r1')).toEqual({
      ...recepta,
      foto,
      passos: [
        { id: 'p1', text: 'Batre' },
        { id: 'p3', text: 'Coure' },
      ],
    })
    expect(await repositori.obteRecepta('r2')).toEqual({ ...nomesFotos, passos: [] })
    expect(await repositori.obteRecepta('r3')).toEqual(sense)
    expect(await fotosDesades()).toEqual(['f-mini', 'f-plat'])
    expect(await textFoto('f-plat')).toBe('f-plat')
  })
})
