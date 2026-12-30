// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { Resposta, Rol } from '../src/dades/protocol.js'
import type { DadesRecepta } from '../src/dades/tipus.js'
import { creaCodi, empremtaDe } from './codis.js'
import type { Magatzem } from './magatzem.js'
import { creaMagatzemMemoria } from './magatzemMemoria.js'
import { creaServidor } from './servidor.js'

/*
 * Proves del servidor amb peticions fetes a mà, com les que faria algú que no fes servir l'app: els
 * permisos s'han de complir encara que la pantalla no ensenyi el botó.
 */

const CLAU = 'frase llarga de prova, amb accents: pèsol'
const FITXER = 'prova/receptari.json'

const PA: DadesRecepta = {
  titol: 'Pa',
  categoriaId: 'altres',
  persones: 2,
  dificultat: 1,
  ingredients: [],
  passos: [],
}
const AMB_FOTO = { ...PA, foto: { id: 'f', miniaturaId: 'm' } }
const imatge = (id: string) => ({
  id,
  base64: Buffer.from([0xff, 0xd8, ...Buffer.from(id)]).toString('base64'),
})
const FOTOS = [imatge('f'), imatge('m')]

function prepara(canvia: (magatzem: Magatzem) => Partial<Magatzem> = () => ({})) {
  const memoria = creaMagatzemMemoria()
  const magatzem = { ...memoria.magatzem, ...canvia(memoria.magatzem) }
  const servidor = creaServidor({ magatzem, clau: CLAU, carpeta: 'prova' })
  async function crida(codi: string, accio: string, cos: object = {}) {
    const resposta = await servidor(
      new Request(`http://prova/api?accio=${accio}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${encodeURIComponent(codi)}` },
        body: JSON.stringify(cos),
      }),
    )
    const dades = (await resposta.json()) as Resposta & { error?: string }
    return { estat: resposta.status, ...dades }
  }
  const foto = (codi: string, id: string) =>
    servidor(
      new Request(`http://prova/api?accio=foto&id=${id}`, {
        headers: { authorization: `Bearer ${encodeURIComponent(codi)}` },
      }),
    )
  const desa = (codi: string, id: string, dades: object, versioBase: number | null, extra = {}) =>
    crida(codi, 'desaReceptes', { receptes: [{ id, dades, versioBase }], ...extra })
  const nouUsuari = async (nom: string, rol: Rol) =>
    (await crida(CLAU, 'creaUsuari', { dades: { nom, rol } })).codi!
  const desat = () => JSON.parse(memoria.textos.get(FITXER)!.text)
  return { ...memoria, servidor, crida, foto, desa, nouUsuari, desat }
}

describe('Accés', () => {
  it('rebutja qualsevol petició sense un codi vàlid, i sense llegir cap dada', async () => {
    const llegeix = vi.fn()
    const { crida, foto, servidor } = prepara(() => ({ llegeixText: llegeix }))
    for (const codi of ['', 'x', '%', 'abcd-efgh-jkmn-pqrs', CLAU.slice(1), creaCodi('una altra')])
      for (const accio of ['sincronitza', 'desaReceptes', 'creaUsuari', 'inexistent'])
        expect((await crida(codi, accio)).estat).toBe(401)
    expect((await foto('', 'f')).status).toBe(401)
    expect((await servidor(new Request('http://prova/api'))).status).toBe(401)
    expect(llegeix).not.toHaveBeenCalled()
  })

  it('un codi ben format però que no és de ningú tampoc no entra', async () => {
    const { crida } = prepara()
    expect((await crida(creaCodi(CLAU), 'sincronitza')).estat).toBe(401)
  })

  it.each([undefined, '', 'massa curt'])(
    "no funciona si el codi de l'administrador és %j",
    async (clau) => {
      const { magatzem } = creaMagatzemMemoria()
      const servidor = creaServidor({ magatzem, clau, carpeta: 'prova' })
      const resposta = await servidor(
        new Request('http://prova/api?accio=sincronitza', {
          method: 'POST',
          headers: { authorization: `Bearer ${clau ?? ''}` },
          body: '{}',
        }),
      )
      expect(resposta.status).toBe(503)
      expect(((await resposta.json()) as { error: string }).error).toMatch(/no està configurat/)
    },
  )

  it("no guarda ni envia cap codi, només l'empremta", async () => {
    const { crida, nouUsuari, textos } = prepara()
    const codi = await nouUsuari('Marta', 'editor')
    const { canvis } = await crida(CLAU, 'sincronitza')
    const guardat = textos.get(FITXER)!.text
    expect(guardat).not.toContain(codi)
    expect(guardat).not.toContain(CLAU)
    expect(JSON.stringify(canvis)).not.toContain(empremtaDe(codi, CLAU))
  })

  it("renovar o anul·lar un codi fa que l'anterior deixi de funcionar, també per a les fotos", async () => {
    const { crida, desa, foto, nouUsuari } = prepara()
    const primer = await nouUsuari('Marta', 'editor')
    const { canvis } = await desa(primer, 'r', AMB_FOTO, null, { fotos: FOTOS })
    expect((await foto(primer, 'f')).status).toBe(200)
    const { id } = canvis.jo
    const segon = (await crida(CLAU, 'renovaCodi', { id })).codi!
    expect((await foto(primer, 'f')).status).toBe(401)
    expect((await crida(primer, 'sincronitza')).estat).toBe(401)
    expect((await crida(segon, 'sincronitza')).estat).toBe(200)
    await crida(CLAU, 'anullaCodi', { id })
    expect((await crida(segon, 'sincronitza')).estat).toBe(401)
  })
})

describe('Permisos', () => {
  const NOMES_ADMINISTRADOR = [
    'esborraRecepta',
    'creaCategoria',
    'actualitzaCategoria',
    'mouCategoria',
    'esborraCategoria',
    'creaUnitat',
    'actualitzaUnitat',
    'esborraUnitat',
    'creaUsuari',
    'actualitzaUsuari',
    'renovaCodi',
    'anullaCodi',
    'anotaCopia',
  ]

  it.each(['editor', 'autor'] as const)(
    'un %s no pot esborrar receptes ni tocar la configuració o els usuaris',
    async (rol) => {
      const { crida, desa, nouUsuari, textos } = prepara()
      const codi = await nouUsuari('Marta', rol)
      await desa(codi, 'r', PA, null)
      const abans = textos.get(FITXER)!.text
      for (const accio of NOMES_ADMINISTRADOR)
        expect(await crida(codi, accio, { id: 'r', dades: { nom: 'x' } })).toMatchObject({
          estat: 403,
        })
      expect(textos.get(FITXER)!.text).toBe(abans)
    },
  )

  it('un autor corregeix les seves receptes i cap altra; un editor, les de tothom', async () => {
    const { desa, nouUsuari } = prepara()
    const autor = await nouUsuari('Pau', 'autor')
    const editor = await nouUsuari('Marta', 'editor')
    const seva = await desa(autor, 'seva', PA, null)
    const altra = await desa(editor, 'altra', PA, null)
    const nou = { ...PA, titol: 'Pa de pagès' }

    expect((await desa(autor, 'seva', nou, seva.canvis.versio)).estat).toBe(200)
    expect(await desa(autor, 'altra', nou, altra.canvis.versio)).toMatchObject({
      estat: 403,
      error: 'Només pots corregir les receptes que has creat tu.',
    })
    const versio = seva.canvis.versio + 2
    expect((await desa(editor, 'seva', { ...nou, persones: 8 }, versio)).estat).toBe(200)
  })

  it("en corregir una recepta d'un altre, continua sent de qui la va crear", async () => {
    const { desa, desat, nouUsuari } = prepara()
    const autor = await nouUsuari('Pau', 'autor')
    const { canvis } = await desa(autor, 'r', PA, null)
    await desa(CLAU, 'r', { ...PA, persones: 3 }, canvis.versio)
    expect(desat().receptes[0]).toMatchObject({ persones: 3, autorId: canvis.jo.id })
  })

  it("ningú no pot fer passar una recepta per d'un altre", async () => {
    const { crida, desat, nouUsuari } = prepara()
    const autor = await nouUsuari('Pau', 'autor')
    await crida(autor, 'desaReceptes', {
      receptes: [{ id: 'r', dades: PA, versioBase: null, autorId: 'admin' }],
    })
    expect(desat().receptes[0].autorId).not.toBe('admin')
  })

  it("l'administrador no pot quedar-se sense accés ni nomenar-ne un altre", async () => {
    const { crida, desat } = prepara()
    for (const accio of ['anullaCodi', 'renovaCodi'])
      expect((await crida(CLAU, accio, { id: 'admin' })).estat).toBe(409)
    const dades = { nom: 'Altre', rol: 'administrador' }
    expect((await crida(CLAU, 'creaUsuari', { dades })).estat).toBe(409)
    await crida(CLAU, 'actualitzaUsuari', { id: 'admin', dades: { nom: 'Jo', rol: 'autor' } })
    expect(desat().usuaris).toEqual([{ id: 'admin', nom: 'Jo', rol: 'administrador', actiu: true }])
  })
})

describe('Desar', () => {
  it("si dues persones desen alhora receptes diferents, no se'n perd cap", async () => {
    const { crida, desa, nouUsuari } = prepara()
    const marta = await nouUsuari('Marta', 'editor')
    const respostes = await Promise.all(
      ['a', 'b', 'c', 'd'].map((id, i) => desa(i % 2 ? marta : CLAU, id, PA, null)),
    )
    expect(respostes.map((r) => r.estat)).toEqual([200, 200, 200, 200])
    const { canvis } = await crida(CLAU, 'sincronitza')
    expect(canvis.receptes.map((r) => r.id).sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('si dues persones desen alhora la mateixa recepta, la segona rep un avís', async () => {
    const { desa, desat, fotos } = prepara()
    const { canvis } = await desa(CLAU, 'r', PA, null)
    const respostes = await Promise.all([
      desa(CLAU, 'r', { ...AMB_FOTO, titol: 'Un' }, canvis.versio, { fotos: FOTOS }),
      desa(CLAU, 'r', { ...PA, titol: 'Dos' }, canvis.versio),
    ])
    expect(respostes.map((r) => r.estat).sort()).toEqual([200, 409])
    // Si la que ha perdut portava foto, no en queda cap rastre.
    expect(fotos.size).toBe(desat().receptes[0].foto ? 2 : 0)
  })

  it('un enviament amb una recepta incorrecta no en desa cap', async () => {
    const { crida, desa, desat, fotos } = prepara()
    await desa(CLAU, 'primera', PA, null)
    const resposta = await crida(CLAU, 'desaReceptes', {
      receptes: [
        { id: 'bona', dades: AMB_FOTO, versioBase: null },
        { id: 'dolenta', dades: { ...PA, categoriaId: 'cap' }, versioBase: null },
      ],
      fotos: FOTOS,
    })
    expect(resposta.estat).toBe(409)
    expect(desat().receptes).toHaveLength(1)
    expect(fotos.size).toBe(0)
  })

  it.each([
    ['sense títol', { ...PA, titol: ' ' }],
    ['amb massa persones', { ...PA, persones: 21 }],
    ['amb una dificultat inexistent', { ...PA, dificultat: 0 }],
    ['amb un ingredient incomplet', { ...PA, ingredients: [{ id: 'i' }] }],
    ['amb una foto fora de la carpeta', { ...PA, foto: { id: '../x', miniaturaId: 'm' } }],
    ['que no és una recepta', null],
  ])('rebutja una recepta %s', async (_, dades) => {
    const { desa } = prepara()
    expect((await desa(CLAU, 'r', dades as object, null)).estat).toBe(400)
  })

  it('no accepta com a foto un fitxer que no és JPEG', async () => {
    const { desa } = prepara()
    const fotos = [{ id: 'f', base64: Buffer.from('<html>').toString('base64') }, imatge('m')]
    expect((await desa(CLAU, 'r', AMB_FOTO, null, { fotos })).estat).toBe(400)
  })

  it('no guarda camps desconeguts', async () => {
    const { desa, desat } = prepara()
    await desa(CLAU, 'r', { ...PA, sorpresa: 1 }, null)
    expect(desat().receptes[0]).not.toHaveProperty('sorpresa')
  })

  it('si el fitxer de dades està malmès, no el substitueix per un de buit', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { crida, desa, textos } = prepara()
    textos.set(FITXER, { text: '{"format":1,"rece', marca: 'x' })
    expect((await crida(CLAU, 'sincronitza')).estat).toBe(503)
    expect((await desa(CLAU, 'r', PA, null)).estat).toBe(503)
    expect(textos.get(FITXER)!.marca).toBe('x')
    vi.restoreAllMocks()
  })

  it("si no es pot saber si s'ha desat, conserva la foto", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { desa, desat, fotos } = prepara((magatzem) => ({
      async escriuText(...parametres) {
        await magatzem.escriuText(...parametres)
        throw new Error('connexió tallada')
      },
    }))
    expect((await desa(CLAU, 'r', AMB_FOTO, null, { fotos: FOTOS })).estat).toBe(503)
    expect(desat().receptes).toHaveLength(1)
    expect(fotos.size).toBe(2)
    vi.restoreAllMocks()
  })

  it('guarda una còpia interna abans del primer canvi de cada dia', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00Z') })
    const { desa, textos } = prepara()
    const { canvis } = await desa(CLAU, 'r', PA, null)
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'))
    await desa(CLAU, 'r', { ...PA, titol: 'Dia 23' }, canvis.versio)
    await desa(CLAU, 'r', { ...PA, titol: 'Més tard' }, canvis.versio + 1)
    expect([...textos.keys()]).toEqual([FITXER, 'prova/copies/dia-23.json'])
    const copia = JSON.parse(textos.get('prova/copies/dia-23.json')!.text)
    expect(copia.receptes[0].titol).toBe('Pa')
    vi.useRealTimers()
  })
})

describe('Tipus de recepta', () => {
  const ajust = { velocitat: 'cullera', segons: 90, temperatura: 'varoma', girInvers: true }
  const ambAjust = (thermomix: object, tipologia = 'thermomix') => ({
    ...PA,
    tipologia,
    passos: [{ id: 'p', text: 'Pastar', thermomix }],
  })

  it('desa els ajustos de Thermomix, i només en receptes de Thermomix', async () => {
    const { desa, desat } = prepara()
    expect((await desa(CLAU, 'a', ambAjust({ ...ajust, altre: 1 }), null)).estat).toBe(200)
    expect((await desa(CLAU, 'b', ambAjust(ajust, 'normal'), null)).estat).toBe(200)
    const [a, b] = desat().receptes
    expect(a).toMatchObject({ tipologia: 'thermomix' })
    expect(a.passos).toEqual([{ id: 'p', text: 'Pastar', thermomix: ajust }])
    expect(b.passos).toEqual([{ id: 'p', text: 'Pastar' }])
  })

  it.each([{ velocitat: 11 }, { velocitat: '3' }, { segons: 0 }, { temperatura: 125 }])(
    "rebutja l'ajust %j",
    async (dolent) => {
      const { desa } = prepara()
      expect((await desa(CLAU, 'a', ambAjust(dolent), null)).estat).toBe(400)
    },
  )

  it("rebutja un tipus desconegut i accepta receptes sense tipus, com les d'abans", async () => {
    const { desa } = prepara()
    expect((await desa(CLAU, 'a', { ...PA, tipologia: 'forn' }, null)).estat).toBe(400)
    expect((await desa(CLAU, 'a', PA, null)).estat).toBe(200)
  })

  it("una app antiga no pot esborrar el tipus ni els ajustos d'una recepta", async () => {
    const { desa, desat } = prepara()
    const { canvis } = await desa(CLAU, 'a', ambAjust(ajust), null)
    const resposta = await desa(CLAU, 'a', { ...PA, titol: 'Pa nou' }, canvis.versio)
    expect(resposta.estat).toBe(409)
    expect(resposta.error).toContain('versió antiga')
    expect(desat().receptes[0].passos[0].thermomix).toEqual(ajust)
  })

  const airfryer = {
    temperatura: 180,
    minuts: 15,
    meitat: 'sacsejar',
    preescalfar: true,
    programa: 'grill',
  }
  const patates = (ajustos: object, tipologia = 'airfryer') => ({
    ...PA,
    tipologia,
    passos: [{ id: 'p', text: 'Coure', airfryer: ajustos }],
  })

  it("desa els ajustos d'Airfryer, i només en receptes d'Airfryer", async () => {
    const { desa, desat } = prepara()
    await desa(CLAU, 'a', patates({ ...airfryer, altre: 1 }), null)
    await desa(CLAU, 'b', patates(airfryer, 'thermomix'), null)
    const [a, b] = desat().receptes
    expect(a.passos).toEqual([{ id: 'p', text: 'Coure', airfryer }])
    expect(b.passos).toEqual([{ id: 'p', text: 'Coure' }])
  })

  it.each([
    { temperatura: 245 },
    { temperatura: 'varoma' },
    { minuts: 0 },
    { minuts: 1441 },
    { meitat: 'res' },
    { programa: 'microones' },
  ])("rebutja l'ajust d'Airfryer %j", async (dolent) => {
    const { desa } = prepara()
    expect((await desa(CLAU, 'a', patates(dolent), null)).estat).toBe(400)
  })

  it("una app que no coneix l'Airfryer no en pot esborrar els ajustos", async () => {
    const { desa, desat } = prepara()
    const { canvis } = await desa(CLAU, 'a', patates(airfryer), null)
    const canviada = { ...PA, tipologia: 'airfryer', titol: 'Nou' }
    const antiga = await desa(CLAU, 'a', canviada, canvis.versio)
    expect(antiga.estat).toBe(409)
    expect(antiga.error).toContain('versió antiga')
    expect(desat().receptes[0].passos[0].airfryer).toEqual(airfryer)
    expect((await desa(CLAU, 'a', canviada, canvis.versio, { format: 2 })).estat).toBe(200)
  })
})
