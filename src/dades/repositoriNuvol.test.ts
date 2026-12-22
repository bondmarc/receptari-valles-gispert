import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CLAU, creaNuvol, jpeg, textJpeg, type Dispositiu } from '../test/nuvol'
import { ErrorDades } from './repositori'
import type { DadesRecepta } from './tipus'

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

let nuvol: ReturnType<typeof creaNuvol>
let repositori: Dispositiu

beforeEach(async () => {
  nuvol = creaNuvol()
  repositori = await nuvol.administrador()
})

describe('Receptes compartides', () => {
  it('desa una recepta i la conserva en tornar a obrir la base de dades', async () => {
    const creada = await repositori.creaRecepta(TRUITA)
    const reoberta = nuvol.dispositiu(repositori.nomBase)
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
    await expect(repositori.actualitzaRecepta('cap', TRUITA)).rejects.toThrow(
      'ha esborrat aquesta recepta',
    )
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
    repositori = nuvol.dispositiu(repositori.nomBase)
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

const textFoto = async (id: string) => textJpeg(await repositori.obteFoto(id))

/** Truita amb foto del plat, més la miniatura. */
const AMB_FOTOS: DadesRecepta = {
  ...TRUITA,
  foto: { id: 'f-plat', miniaturaId: 'f-mini' },
}
const FOTOS = new Map([
  ['f-plat', jpeg('plat')],
  ['f-mini', jpeg('mini')],
])

/** Totes les fotos que ocupen espai al servidor i al dispositiu, es facin servir o no. */
async function fotosDesades(): Promise<IDBValidKey[]> {
  const alDispositiu = await new Promise<IDBValidKey[]>((resol, rebutja) => {
    const obertura = indexedDB.open(repositori.nomBase)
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
  const alServidor = [...nuvol.fotos.keys()].map((cami) => /([^/]+)\.jpg$/.exec(cami)![1]).sort()
  expect(alServidor).toEqual(alDispositiu)
  return alDispositiu
}

describe('Fotos', () => {
  it('desa les fotos amb la recepta i les conserva en tornar a obrir la base de dades', async () => {
    const { id } = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    repositori = nuvol.dispositiu(repositori.nomBase)
    expect(await repositori.obteRecepta(id)).toMatchObject(AMB_FOTOS)
    expect(await textFoto('f-plat')).toBe('plat')
    expect(await textFoto('f-mini')).toBe('mini')
    expect((await repositori.obteFoto('f-plat'))?.type).toBe('image/jpeg')
    await expect(repositori.obteFoto('cap')).rejects.toThrow('ja no existeix')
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
    ).rejects.toThrow('Falta la foto')
    expect(await repositori.llistaReceptes()).toEqual([recepta])
    expect(await fotosDesades()).toEqual([])
  })
})

describe('Sincronització entre dispositius', () => {
  it('un altre dispositiu rep les receptes noves, les canviades i les esborrades', async () => {
    const { repositori: marta } = await nuvol.usuari(repositori, 'Marta', 'editor')
    const una = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    const altra = await repositori.creaRecepta(TRUITA)
    await marta.sincronitza()
    expect(await marta.llistaReceptes()).toHaveLength(2)
    expect(await textJpeg(await marta.obteFoto('f-plat'))).toBe('plat')

    await repositori.actualitzaRecepta(altra.id, { ...TRUITA, titol: 'Truita de patates' })
    await repositori.esborraRecepta(una.id)
    await marta.sincronitza()
    expect((await marta.llistaReceptes()).map((r) => r.titol)).toEqual(['Truita de patates'])
  })

  it('només baixa el que ha canviat', async () => {
    const { repositori: marta } = await nuvol.usuari(repositori, 'Marta', 'editor')
    await repositori.creaRecepta(TRUITA)
    await marta.sincronitza()
    const segona = await repositori.creaRecepta({ ...TRUITA, titol: 'Paella' })
    const rebudes: string[][] = []
    const espia = nuvol.dispositiu(marta.nomBase, async (adreca, opcions) => {
      const resposta = await nuvol.envia(adreca, opcions)
      const { canvis } = await resposta.clone().json()
      rebudes.push(canvis.receptes.map((r: { id: string }) => r.id))
      return resposta
    })
    await espia.sincronitza()
    await espia.sincronitza()
    expect(rebudes).toEqual([[segona.id], []])
    expect(await espia.llistaReceptes()).toHaveLength(2)
  })

  it('sense connexió es poden consultar les receptes i les fotos, però no desar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { repositori: marta } = await nuvol.usuari(repositori, 'Marta', 'editor')
    const { id } = await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    await marta.sincronitza()
    await vi.waitFor(() => expect(marta.situacio().fotosPendents).toBe(0))
    await vi.waitFor(async () =>
      expect(nuvol.xarxa.peticions.filter((p) => p.includes('foto'))).toHaveLength(2),
    )

    nuvol.xarxa.connectada = false
    const reoberta = nuvol.dispositiu(marta.nomBase)
    await reoberta.sincronitza()
    expect(reoberta.situacio()).toMatchObject({ jo: { nom: 'Marta' }, sincronitzant: false })
    expect(reoberta.situacio().avis).toMatch(/No hi ha connexió/)
    expect(await reoberta.obteRecepta(id)).toMatchObject(AMB_FOTOS)
    expect(await textJpeg(await reoberta.obteFoto('f-plat'))).toBe('plat')
    await expect(reoberta.actualitzaRecepta(id, TRUITA)).rejects.toThrow('No hi ha connexió')
    expect(await reoberta.obteRecepta(id)).toMatchObject(AMB_FOTOS)

    nuvol.xarxa.connectada = true
    await reoberta.sincronitza()
    expect(reoberta.situacio().avis).toBeNull()
    vi.restoreAllMocks()
  })

  it('si dues persones editen la mateixa recepta, la segona no trepitja la primera', async () => {
    const { repositori: marta } = await nuvol.usuari(repositori, 'Marta', 'editor')
    const { id, versio } = await repositori.creaRecepta(TRUITA)
    await marta.sincronitza()
    await marta.actualitzaRecepta(id, { ...TRUITA, titol: 'De la Marta' })
    await repositori.sincronitza()
    // S'havia obert per editar abans de sincronitzar.
    await expect(
      repositori.actualitzaRecepta(id, { ...TRUITA, titol: 'Meva' }, undefined, versio),
    ).rejects.toThrow('algú altre ha canviat')
    expect((await repositori.obteRecepta(id))?.titol).toBe('De la Marta')
  })

  it('si es perd la resposta i es torna a desar, la recepta no es duplica', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    let talla = true
    const inestable = nuvol.dispositiu(repositori.nomBase, async (adreca, opcions) => {
      const resposta = await nuvol.envia(adreca, opcions)
      if (talla && adreca.includes('desaReceptes')) throw new TypeError('Failed to fetch')
      return resposta
    })
    await expect(inestable.creaRecepta(AMB_FOTOS, FOTOS, 'r')).rejects.toThrow('No hi ha connexió')
    talla = false
    expect((await inestable.creaRecepta(AMB_FOTOS, FOTOS, 'r')).id).toBe('r')
    expect(await inestable.llistaReceptes()).toHaveLength(1)
    expect(nuvol.fotos.size).toBe(2)
    vi.restoreAllMocks()
  })

  it('una resposta que arriba tard no fa tornar enrere la còpia', async () => {
    let deixaAnar = () => {}
    const espera = new Promise<void>((resol) => (deixaAnar = resol))
    const lent = nuvol.dispositiu(repositori.nomBase, async (adreca, opcions) => {
      const resposta = await nuvol.envia(adreca, opcions)
      if (adreca.includes('sincronitza')) await espera
      return resposta
    })
    const sincronitzant = lent.sincronitza()
    await vi.waitFor(() => expect(nuvol.xarxa.peticions.at(-1)).toMatch(/sincronitza/))
    await lent.creaRecepta(TRUITA)
    deixaAnar()
    await sincronitzant
    expect(await lent.llistaReceptes()).toHaveLength(1)
  })
})

describe("Codis d'accés", () => {
  it('no deixa entrar amb un codi inventat', async () => {
    const nou = nuvol.dispositiu()
    await expect(nou.entra('abcd-efgh-jkmn-pqrs')).rejects.toThrow('no és vàlid')
    await expect(nou.entra('  ')).rejects.toThrow("Escriu el teu codi d'accés")
    expect(nou.situacio().jo).toBeNull()
    expect(await nou.llistaReceptes()).toEqual([])
  })

  it('accepta el codi en majúscules, sense guions i amb espais', async () => {
    const codi = await repositori.creaUsuari({ nom: 'Marta', rol: 'autor' })
    const nou = nuvol.dispositiu()
    await nou.entra(` ${codi.toUpperCase().replaceAll('-', ' ')} `)
    expect(nou.situacio().jo).toMatchObject({ nom: 'Marta', rol: 'autor' })
  })

  it("en treure-li l'accés, deixa de veure les receptes i no pot desar", async () => {
    const { repositori: marta } = await nuvol.usuari(repositori, 'Marta', 'editor')
    const { id } = marta.situacio().jo!
    await repositori.anullaCodi(id)
    await expect(marta.creaRecepta(TRUITA)).rejects.toThrow('no és vàlid')
    await marta.sincronitza()
    expect(marta.situacio().jo).toBeNull()
    expect(marta.situacio().avis).toMatch(/ja no és vàlid/)

    const codi = await repositori.renovaCodi(id)
    await marta.entra(codi)
    expect(marta.situacio()).toMatchObject({ jo: { nom: 'Marta', actiu: true }, avis: null })
  })

  it('en sortir, esborra les dades del dispositiu i no les del servidor', async () => {
    await repositori.creaRecepta(AMB_FOTOS, FOTOS)
    await repositori.surt()
    expect(repositori.situacio().jo).toBeNull()
    expect(await repositori.llistaReceptes()).toEqual([])
    await repositori.entra(CLAU)
    expect(await repositori.llistaReceptes()).toHaveLength(1)
  })
})
