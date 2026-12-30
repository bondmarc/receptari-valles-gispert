import {
  acabada,
  blobDeFoto,
  creaConnexio,
  ErrorEspai,
  resultat,
  totsElsDe,
  type FotoDesada,
} from './indexedDB'
import { creaPassosFets } from './passosFets'
import {
  FORMAT_RECEPTES,
  MIDA_LOT,
  type Canvis,
  type Enviament,
  type FotoEnviada,
  type Posicio,
  type Resposta,
  type Usuari,
} from './protocol'
import { ErrorDades, type FotosNoves, type Repositori, type Situacio } from './repositori'
import type { Categoria, DadesRecepta, Recepta, Unitat } from './tipus'

/*
 * Receptari compartit. El servidor té les dades bones i cada dispositiu en guarda una còpia. Es
 * llegeix sempre de la còpia; els canvis van primer al servidor i, si els accepta, a la còpia.
 */

const VERSIO = 1
const TOTS = ['receptes', 'categories', 'unitats', 'usuaris', 'fotos', 'sessio']

/** Màxim de receptes per enviament, encara que no portin fotos. */
const RECEPTES_LOT = 50
const BAIXADES_ALHORA = 4
const ESPERA_MAXIMA = 60_000

/** Única fila del magatzem «sessio». */
interface Sessio {
  id: 'sessio'
  /** `null` si s'ha d'entrar un codi. La còpia de les dades es conserva, però no s'ensenya. */
  codi: string | null
  jo: Usuari | null
  posicio: Posicio
  sincronitzatEl: string | null
  copiaEl: string | null
}

const SENSE_SESSIO: Sessio = {
  id: 'sessio',
  codi: null,
  jo: null,
  posicio: { base: null, versio: 0 },
  sincronitzatEl: null,
  copiaEl: null,
}

/** El servidor no accepta el codi. */
class ErrorCodi extends ErrorDades {}

export type Envia = (adreca: string, opcions: RequestInit) => Promise<Response>

function obreBase(nom: string): Promise<IDBDatabase> {
  const peticio = indexedDB.open(nom, VERSIO)
  peticio.onupgradeneeded = () => {
    TOTS.forEach((magatzem) => peticio.result.createObjectStore(magatzem, { keyPath: 'id' }))
  }
  return resultat(peticio)
}

const perOrdre = (a: { ordre: number }, b: { ordre: number }) => a.ordre - b.ordre

const idsFotos = ({ foto }: DadesRecepta): string[] => (foto ? [foto.miniaturaId, foto.id] : [])

async function enBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  // A trossos: el navegador no admet cent mil paràmetres de cop.
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}

export function creaRepositoriNuvol({
  nomBase = 'receptari-compartit',
  envia = (adreca, opcions) => fetch(adreca, opcions),
}: { nomBase?: string; envia?: Envia } = {}): Repositori {
  const base = creaConnexio(() => obreBase(nomBase))
  const passosFets = creaPassosFets(`${nomBase}:passos-fets`)

  let situacio: Situacio = {
    jo: undefined,
    sincronitzant: false,
    avis: null,
    sincronitzatEl: null,
    copiaEl: null,
    fotosPendents: 0,
    revisio: 0,
  }
  const oients = new Set<() => void>()
  function publica(canvis: Partial<Situacio>) {
    situacio = { ...situacio, ...canvis }
    oients.forEach((avisa) => avisa())
  }

  async function llegeixTot<T>(magatzem: string): Promise<T[]> {
    return totsElsDe<T>((await base()).transaction(magatzem), magatzem)
  }

  const sessioDe = async (transaccio: IDBTransaction) =>
    (await resultat<Sessio | undefined>(transaccio.objectStore('sessio').get('sessio'))) ??
    SENSE_SESSIO

  const llegeixSessio = async () => sessioDe((await base()).transaction('sessio'))

  async function desaSessio(sessio: Sessio) {
    const transaccio = (await base()).transaction('sessio', 'readwrite')
    transaccio.objectStore('sessio').put(sessio)
    await acabada(transaccio)
  }

  /** Publica la sessió desada i fa que les pantalles tornin a llegir les dades. */
  async function refresca() {
    const { codi, jo, sincronitzatEl, copiaEl } = await llegeixSessio()
    publica({
      jo: codi === null ? null : jo,
      sincronitzatEl,
      copiaEl,
      revisio: situacio.revisio + 1,
    })
  }

  const inici = refresca().catch((error: unknown) => {
    console.error(error)
    publica({
      jo: null,
      avis: "No s'han pogut llegir les dades d'aquest dispositiu. Si fas servir una finestra privada o d'incògnit, prova-ho amb una de normal.",
    })
  })

  /* ---- Peticions ---- */

  async function demana(codi: string, adreca: string, opcions: RequestInit): Promise<Response> {
    let resposta: Response
    try {
      resposta = await envia(adreca, {
        ...opcions,
        cache: 'no-store',
        signal: AbortSignal.timeout(ESPERA_MAXIMA),
        headers: {
          ...opcions.headers,
          // Un codi amb accents no es pot enviar tal qual en una capçalera.
          Authorization: `Bearer ${encodeURIComponent(codi)}`,
        },
      })
    } catch (error) {
      console.error(error)
      throw new ErrorDades(
        'No hi ha connexió amb el receptari compartit. Comprova que tens internet i torna-ho a provar.',
      )
    }
    if (resposta.ok) return resposta
    const { error } = (await resposta.json().catch(() => ({}))) as { error?: string }
    const missatge =
      error ?? "El receptari compartit no respon. Torna-ho a provar d'aquí a una estona."
    throw resposta.status === 401 ? new ErrorCodi(missatge) : new ErrorDades(missatge)
  }

  async function crida(codi: string, accio: string, cos: object): Promise<Resposta> {
    const resposta = await demana(codi, `/api?accio=${accio}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cos),
    })
    return (await resposta.json().catch(() => {
      throw new ErrorDades("El receptari compartit no respon bé. Torna-ho a provar d'aquí a poc.")
    })) as Resposta
  }

  /* ---- Còpia del dispositiu ---- */

  /**
   * Aplica a la còpia els canvis rebuts, tots o cap. `demanada` és la posició que tenia la còpia en
   * demanar-los: si mentrestant ha avançat més, la resposta ha arribat tard i s'ignora.
   */
  async function aplica(codi: string, canvis: Canvis, demanada: Posicio, fotos: FotoDesada[]) {
    const transaccio = (await base()).transaction(TOTS, 'readwrite')
    const final = acabada(transaccio)
    try {
      await escriuCanvis(transaccio, codi, canvis, demanada, fotos)
    } catch (error) {
      // Si no hi cap, el motiu de veritat el porta la transacció.
      await final
      throw error
    }
    await final
  }

  async function escriuCanvis(
    transaccio: IDBTransaction,
    codi: string,
    canvis: Canvis,
    demanada: Posicio,
    fotos: FotoDesada[],
  ) {
    const magatzem = (nom: string) => transaccio.objectStore(nom)
    const sessio = await sessioDe(transaccio)
    const haSortit = sessio.codi !== codi
    const haAvancat =
      sessio.posicio.base === canvis.base &&
      sessio.posicio.versio > canvis.versio &&
      sessio.posicio.versio !== demanada.versio
    const altraBase = !canvis.complet && sessio.posicio.base !== canvis.base
    if (haSortit || haAvancat || altraBase) return

    if (canvis.complet) magatzem('receptes').clear()
    canvis.receptes.forEach((recepta) => magatzem('receptes').put(recepta))
    canvis.esborrades.forEach((id) => magatzem('receptes').delete(id))
    for (const nom of ['categories', 'unitats', 'usuaris'] as const) {
      magatzem(nom).clear()
      canvis[nom].forEach((element) => magatzem(nom).put(element))
    }
    fotos.forEach((foto) => magatzem('fotos').put(foto))
    const enUs = new Set((await totsElsDe<Recepta>(transaccio, 'receptes')).flatMap(idsFotos))
    const desades = (await resultat(magatzem('fotos').getAllKeys())) as string[]
    desades.filter((id) => !enUs.has(id)).forEach((id) => magatzem('fotos').delete(id))
    magatzem('sessio').put({
      ...sessio,
      jo: canvis.jo,
      posicio: { base: canvis.base, versio: canvis.versio },
      sincronitzatEl: new Date().toISOString(),
      copiaEl: canvis.copiaEl ?? null,
    } satisfies Sessio)
  }

  /** Fa un canvi al servidor i, si l'accepta, el passa a la còpia. */
  async function executa(accio: string, cos: object, fotosNoves: FotosNoves = new Map()) {
    const { codi, posicio } = await llegeixSessio()
    if (codi === null) throw new ErrorDades("Has d'entrar amb el teu codi.")
    const fotos = await Promise.all(
      [...fotosNoves].map(async ([id, blob]) => ({
        enviada: { id, base64: await enBase64(blob) } satisfies FotoEnviada,
        desada: { id, tipus: blob.type, bytes: await blob.arrayBuffer() } satisfies FotoDesada,
      })),
    )
    const resposta = await crida(codi, accio, {
      ...cos,
      posicio,
      ...(fotos.length > 0 && { fotos: fotos.map(({ enviada }) => enviada) }),
    })
    try {
      const { canvis } = resposta
      const desades = fotos.map(({ desada }) => desada)
      await aplica(codi, canvis, posicio, desades).catch((error: unknown) => {
        if (!(error instanceof ErrorEspai) || desades.length === 0) throw error
        return aplica(codi, canvis, posicio, [])
      })
    } catch (error) {
      console.error(error)
      throw new ErrorDades(
        "El canvi s'ha desat al receptari compartit, però aquest dispositiu no l'ha pogut guardar. Allibera espai i sincronitza.",
      )
    }
    await refresca()
    return resposta
  }

  async function executaAmbCodi(accio: string, cos: object): Promise<string> {
    const { codi } = await executa(accio, cos)
    if (!codi) throw new ErrorDades('El receptari compartit no ha retornat cap codi.')
    return codi
  }

  /* ---- Fotos ---- */

  const baixades = new Map<string, Promise<Blob | undefined>>()

  /** Baixa una foto i la guarda. Si no es pot guardar per falta d'espai, igualment la retorna. */
  function baixaFoto(id: string): Promise<Blob | undefined> {
    const enCurs = baixades.get(id)
    if (enCurs) return enCurs
    const baixada = (async () => {
      const { codi } = await llegeixSessio()
      if (codi === null) return undefined
      const adreca = `/api?accio=foto&id=${encodeURIComponent(id)}`
      const resposta = await demana(codi, adreca, { method: 'GET' })
      const foto: FotoDesada = { id, tipus: 'image/jpeg', bytes: await resposta.arrayBuffer() }
      try {
        const transaccio = (await base()).transaction(['fotos', 'sessio'], 'readwrite')
        const final = acabada(transaccio)
        // Si mentrestant s'ha sortit de l'app, no ha de quedar res al dispositiu.
        if ((await sessioDe(transaccio)).codi === codi) transaccio.objectStore('fotos').put(foto)
        await final
      } catch (error) {
        console.error(error)
      }
      return blobDeFoto(foto)
    })().finally(() => baixades.delete(id))
    baixades.set(id, baixada)
    return baixada
  }

  let baixantFotos = false

  /** Baixa les fotos que falten, primer les miniatures. Si falla, es reprendrà a la propera. */
  async function baixaFotosPendents() {
    if (baixantFotos) return
    baixantFotos = true
    try {
      const receptes = await llegeixTot<Recepta>('receptes')
      const transaccio = (await base()).transaction('fotos')
      const desades = new Set(await resultat(transaccio.objectStore('fotos').getAllKeys()))
      const pendents = [
        ...receptes.flatMap(({ foto }) => foto?.miniaturaId ?? []),
        ...receptes.flatMap(({ foto }) => foto?.id ?? []),
      ].filter((id) => !desades.has(id))
      let falten = pendents.length
      let errors = 0
      publica({ fotosPendents: falten })
      const baixador = async () => {
        for (let id = pendents.shift(); id && errors < 3; id = pendents.shift()) {
          try {
            await baixaFoto(id)
            publica({ fotosPendents: --falten })
          } catch {
            errors++
          }
        }
      }
      await Promise.all(Array.from({ length: BAIXADES_ALHORA }, baixador))
    } catch (error) {
      console.error(error)
    } finally {
      baixantFotos = false
    }
  }

  /* ---- Sincronització ---- */

  async function baixaCanvis(codi: string, posicio: Posicio) {
    const { canvis } = await crida(codi, 'sincronitza', { posicio })
    return () => aplica(codi, canvis, posicio, [])
  }

  let enCurs: Promise<void> | undefined

  async function sincronitza() {
    await inici
    const sessio = await llegeixSessio()
    if (sessio.codi === null) return
    publica({ sincronitzant: true })
    try {
      const desa = await baixaCanvis(sessio.codi, sessio.posicio)
      await desa()
      publica({ avis: null })
      await refresca()
      void baixaFotosPendents()
    } catch (error) {
      if (error instanceof ErrorCodi) {
        // La còpia es conserva: si és un error de configuració, no s'ha de perdre res.
        const actual = await llegeixSessio()
        if (actual.codi === sessio.codi) await desaSessio({ ...actual, codi: null })
        publica({ avis: "El teu codi ja no és vàlid. Demana'n un de nou a l'administrador." })
        await refresca()
      } else {
        if (!(error instanceof ErrorDades)) console.error(error)
        publica({
          avis:
            error instanceof ErrorDades
              ? error.message
              : "No s'han pogut guardar els canvis en aquest dispositiu.",
        })
      }
    } finally {
      publica({ sincronitzant: false })
    }
  }

  const obteRecepta = async (id: string) =>
    resultat<Recepta | undefined>(
      (await base()).transaction('receptes').objectStore('receptes').get(id),
    )

  async function desaUna(enviament: Enviament, fotosNoves: FotosNoves): Promise<Recepta> {
    const enUs = new Set(idsFotos(enviament.dades))
    const fotos = new Map([...fotosNoves].filter(([id]) => enUs.has(id)))
    await executa('desaReceptes', { format: FORMAT_RECEPTES, receptes: [enviament] }, fotos)
    const desada = await obteRecepta(enviament.id)
    if (!desada) throw new ErrorDades('Algú ha esborrat aquesta recepta just després de desar-la.')
    return desada
  }

  return {
    situacio: () => situacio,
    escolta(avisa) {
      oients.add(avisa)
      return () => oients.delete(avisa)
    },

    async entra(codi) {
      await inici
      const net = codi.trim()
      if (!net) throw new ErrorDades("Escriu el teu codi d'accés.")
      const sessio = await llegeixSessio()
      const desa = await baixaCanvis(net, sessio.posicio)
      await desaSessio({ ...sessio, codi: net })
      await desa()
      publica({ avis: null })
      await refresca()
      void baixaFotosPendents()
    },

    async surt() {
      const transaccio = (await base()).transaction(TOTS, 'readwrite')
      TOTS.forEach((magatzem) => transaccio.objectStore(magatzem).clear())
      await acabada(transaccio)
      passosFets.esborra()
      publica({ avis: null, fotosPendents: 0 })
      await refresca()
    },

    sincronitza() {
      enCurs ??= sincronitza()
        .catch((error: unknown) => console.error(error))
        .finally(() => {
          enCurs = undefined
        })
      return enCurs
    },

    async llistaReceptes() {
      const receptes = await llegeixTot<Recepta>('receptes')
      return receptes.sort((a, b) => a.titol.localeCompare(b.titol, 'ca'))
    },

    obteRecepta,

    creaRecepta(dades, fotosNoves = new Map(), id = crypto.randomUUID()) {
      return desaUna({ id, dades, versioBase: null }, fotosNoves)
    },

    async actualitzaRecepta(id, dades, fotosNoves = new Map(), versioBase) {
      const base = versioBase ?? (await obteRecepta(id))?.versio ?? 0
      return desaUna({ id, dades, versioBase: base }, fotosNoves)
    },

    async desaReceptes(enviaments, obteFoto, onProgres) {
      let lot: Enviament[] = []
      let fotos = new Map<string, Blob>()
      let mida = 0
      let fetes = 0
      async function enviaLot() {
        if (lot.length === 0) return
        await executa('desaReceptes', { format: FORMAT_RECEPTES, receptes: lot }, fotos)
        fetes += lot.length
        onProgres?.(fetes)
        lot = []
        fotos = new Map()
        mida = 0
      }
      for (const enviament of enviaments) {
        const seves: [string, Blob][] = []
        for (const id of idsFotos(enviament.dades)) {
          const blob = await obteFoto(id)
          if (blob) seves.push([id, blob])
        }
        // En base64, una foto ocupa quatre terços del que pesa.
        const pes = seves.reduce((total, [, blob]) => total + (blob.size * 4) / 3, 0)
        if (lot.length >= RECEPTES_LOT || mida + pes > MIDA_LOT) await enviaLot()
        lot.push(enviament)
        seves.forEach(([id, blob]) => fotos.set(id, blob))
        mida += pes
      }
      await enviaLot()
    },

    async esborraRecepta(id) {
      await executa('esborraRecepta', { id })
    },

    async obteFoto(id) {
      const transaccio = (await base()).transaction('fotos')
      const foto = await resultat<FotoDesada | undefined>(transaccio.objectStore('fotos').get(id))
      return blobDeFoto(foto) ?? baixaFoto(id)
    },

    passosFets: passosFets.llegeix,
    desaPassosFets: passosFets.desa,

    async llistaCategories() {
      return (await llegeixTot<Categoria>('categories')).sort(perOrdre)
    },
    async creaCategoria(dades) {
      await executa('creaCategoria', { dades })
    },
    async actualitzaCategoria(id, dades) {
      await executa('actualitzaCategoria', { id, dades })
    },
    async mouCategoria(id, direccio) {
      await executa('mouCategoria', { id, direccio })
    },
    async esborraCategoria(id) {
      await executa('esborraCategoria', { id })
    },

    async llistaUnitats() {
      return (await llegeixTot<Unitat>('unitats')).sort(perOrdre)
    },
    async creaUnitat(dades) {
      await executa('creaUnitat', { dades })
    },
    async actualitzaUnitat(id, dades) {
      await executa('actualitzaUnitat', { id, dades })
    },
    async esborraUnitat(id) {
      await executa('esborraUnitat', { id })
    },

    async llistaUsuaris() {
      return (await llegeixTot<Usuari>('usuaris')).sort((a, b) => a.nom.localeCompare(b.nom, 'ca'))
    },
    creaUsuari: (dades) => executaAmbCodi('creaUsuari', { dades }),
    async actualitzaUsuari(id, dades) {
      await executa('actualitzaUsuari', { id, dades })
    },
    renovaCodi: (id) => executaAmbCodi('renovaCodi', { id }),
    async anullaCodi(id) {
      await executa('anullaCodi', { id })
    },

    async anotaCopia() {
      await executa('anotaCopia', {})
    },
  }
}
