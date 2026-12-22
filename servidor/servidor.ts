import type { Canvis, Posicio, Resposta, Usuari } from '../src/dades/protocol.js'
import { ID_ADMINISTRADOR } from '../src/dades/protocol.js'
import { creaCodi, empremtaDe, esAdministrador, LLARG_MINIM_ADMINISTRADOR } from './codis.js'
import { ErrorPeticio } from './errors.js'
import { estatInicial, fotosEnUs, type Estat, type UsuariDesat } from './estat.js'
import type { Magatzem } from './magatzem.js'
import { OPERACIONS } from './operacions.js'
import { identificador, llegeixFotos, llegeixPosicio, objecte } from './valida.js'

interface Configuracio {
  magatzem: Magatzem
  /** Codi de l'administrador, de la configuració de Vercel. */
  clau: string | undefined
  /** Carpeta del magatzem: separa les dades de l'app publicada de les de les versions de prova. */
  carpeta: string
}

/** Intents de desar quan coincideixen diverses persones. */
const INTENTS = 6
/**
 * Temps durant el qual les fotos es fien de l'última comprovació de l'accés, en mil·lisegons. Un
 * dispositiu nou en baixa moltes de cop i no cal rellegir totes les dades per a cadascuna.
 */
const MEMORIA_FOTOS = 60_000

const SENSE_MEMORIA_CAU = { 'Cache-Control': 'private, no-store' }

function publica({ id, nom, rol, actiu }: UsuariDesat): Usuari {
  return { id, nom, rol, actiu }
}

function canvisDesDe(estat: Estat, { base, versio }: Posicio, jo: UsuariDesat): Canvis {
  const complet = base !== estat.base || versio > estat.versio
  const nou = (element: { versio: number }) => complet || element.versio > versio
  return {
    base: estat.base,
    versio: estat.versio,
    complet,
    jo: publica(jo),
    receptes: estat.receptes.filter(nou),
    esborrades: complet ? [] : estat.esborrades.filter(nou).map(({ id }) => id),
    categories: estat.categories,
    unitats: estat.unitats,
    usuaris: estat.usuaris.map(publica),
    ...(jo.rol === 'administrador' && estat.copiaEl && { copiaEl: estat.copiaEl }),
  }
}

export function creaServidor({ magatzem, clau, carpeta }: Configuracio) {
  const fitxer = `${carpeta}/receptari.json`
  const camiFoto = (id: string) => `${carpeta}/fotos/${id}.jpg`
  let ultimLlegit: { estat: Estat; moment: number } | undefined

  async function llegeixEstat(): Promise<{ estat: Estat; marca: string | null; text: string }> {
    const desat = await magatzem.llegeixText(fitxer)
    // Un fitxer il·legible ha d'aturar-ho tot: si es prengués per buit, es perdrien les receptes.
    const estat = desat ? (JSON.parse(desat.text) as Estat) : estatInicial()
    if (estat.format !== 1) throw new Error(`Format de dades desconegut: ${estat.format}`)
    if (desat) ultimLlegit = { estat, moment: Date.now() }
    return { estat, marca: desat?.marca ?? null, text: desat?.text ?? '' }
  }

  /** Comprova la forma del codi sense llegir cap dada. Retorna com trobar-ne l'usuari. */
  function llegeixCredencial(peticio: Request, clauServidor: string) {
    let codi: string
    try {
      codi = decodeURIComponent(
        peticio.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '',
      )
    } catch {
      codi = ''
    }
    const administrador = esAdministrador(codi, clauServidor)
    const empremta = administrador ? null : empremtaDe(codi, clauServidor)
    if (!administrador && !empremta) throw codiIncorrecte()
    return (estat: Estat): UsuariDesat => {
      const usuari = estat.usuaris.find((u) =>
        administrador ? u.id === ID_ADMINISTRADOR : u.actiu && u.empremta === empremta,
      )
      if (!usuari) throw codiIncorrecte()
      return usuari
    }
  }

  async function baixaFoto(id: string, identifica: (estat: Estat) => UsuariDesat) {
    const recent = ultimLlegit && Date.now() - ultimLlegit.moment < MEMORIA_FOTOS
    let estat = recent ? ultimLlegit!.estat : (await llegeixEstat()).estat
    if (recent && !fotosEnUs(estat).has(id)) estat = (await llegeixEstat()).estat
    identifica(estat)
    const bytes = fotosEnUs(estat).has(id) ? await magatzem.llegeixFoto(camiFoto(id)) : null
    if (!bytes) throw new ErrorPeticio(404, 'Aquesta foto ja no existeix.')
    return new Response(bytes, {
      headers: {
        ...SENSE_MEMORIA_CAU,
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  /** Còpia del dia abans de canviar res: 31 fitxers que es van reescrivint, un per dia del mes. */
  async function guardaCopiaDiaria(text: string, { receptes, darrerCanvi }: Estat, avui: string) {
    if (receptes.length === 0 || darrerCanvi === avui) return
    await magatzem.copiaText(`${carpeta}/copies/dia-${avui.slice(8)}.json`, text)
  }

  async function modifica(
    nom: string,
    cos: Record<string, unknown>,
    identifica: (estat: Estat) => UsuariDesat,
    clauServidor: string,
  ): Promise<Resposta> {
    const operacio = OPERACIONS[nom]
    const fotos = llegeixFotos(cos.fotos)
    /** Fotos pujades en aquesta petició. Si al final no es desa la recepta, s'han d'esborrar. */
    const pujades = new Set<string>()
    let vigents = new Set<string>()
    try {
      for (let intent = 0; intent < INTENTS; intent++) {
        const { estat, marca, text } = await llegeixEstat()
        const nou = structuredClone(estat)
        const usuari = identifica(nou)
        if (operacio.nomesAdministrador && usuari.rol !== 'administrador')
          throw new ErrorPeticio(403, "Això només ho pot fer l'administrador.")
        nou.versio++
        const abans = fotosEnUs(estat)
        vigents = abans
        const extra = operacio.executa({
          estat: nou,
          usuari,
          cos,
          fotos: new Set([...abans, ...fotos.keys()]),
          nouCodi() {
            const codi = creaCodi(clauServidor)
            return { codi, empremta: empremtaDe(codi, clauServidor)! }
          },
        })
        const despres = fotosEnUs(nou)
        const perPujar = [...fotos].filter(
          ([id]) => despres.has(id) && !abans.has(id) && !pujades.has(id),
        )
        // Primer les fotos: una recepta desada no ha d'apuntar mai a una foto que no hi és.
        for (const [id, bytes] of perPujar) {
          pujades.add(id)
          await magatzem.escriuFoto(camiFoto(id), bytes)
        }
        const avui = new Date().toISOString().slice(0, 10)
        await guardaCopiaDiaria(text, estat, avui)
        nou.darrerCanvi = avui
        // Si la resposta es perd, no se sap si s'ha desat: per si de cas, es conserven les fotos.
        vigents = new Set([...abans, ...despres])
        if (!(await magatzem.escriuText(fitxer, JSON.stringify(nou), marca))) {
          vigents = abans
          continue
        }
        ultimLlegit = { estat: nou, moment: Date.now() }
        await treuFotos([...abans].filter((id) => !despres.has(id)))
        return { canvis: canvisDesDe(nou, llegeixPosicio(cos.posicio), usuari), ...extra }
      }
      throw new ErrorPeticio(503, "Hi ha massa gent desant alhora. Torna-ho a provar d'aquí a poc.")
    } finally {
      await treuFotos([...pujades].filter((id) => !vigents.has(id)))
    }
  }

  /** Si falla, només queda un fitxer que no fa servir ningú: no ha d'espatllar el que ja s'ha desat. */
  async function treuFotos(ids: string[]) {
    await magatzem.esborraFotos(ids.map(camiFoto)).catch((error: unknown) => console.error(error))
  }

  async function aten(peticio: Request): Promise<Response> {
    if (!clau || clau.trim().length < LLARG_MINIM_ADMINISTRADOR)
      throw new ErrorPeticio(
        503,
        `El receptari compartit encara no està configurat: falta el codi de l'administrador a Vercel, de ${LLARG_MINIM_ADMINISTRADOR} caràcters com a mínim.`,
      )
    const identifica = llegeixCredencial(peticio, clau)
    const parametres = new URL(peticio.url, 'http://localhost').searchParams
    const accio = parametres.get('accio') ?? ''

    if (peticio.method === 'GET' && accio === 'foto')
      return baixaFoto(identificador(parametres.get('id')), identifica)
    if (peticio.method !== 'POST') throw new ErrorPeticio(405, 'Petició desconeguda.')

    const cos = objecte(await peticio.json().catch(() => null), 'la petició')
    if (accio === 'sincronitza') {
      const llegit = await llegeixEstat()
      let { estat } = llegit
      if (llegit.marca === null) {
        // Primer cop que s'entra: es desa el receptari buit perquè tothom parteixi del mateix.
        identifica(estat)
        await magatzem.escriuText(fitxer, JSON.stringify(estat), null)
        estat = (await llegeixEstat()).estat
      }
      const jo = identifica(estat)
      const resposta: Resposta = { canvis: canvisDesDe(estat, llegeixPosicio(cos.posicio), jo) }
      return Response.json(resposta, { headers: SENSE_MEMORIA_CAU })
    }
    if (!Object.hasOwn(OPERACIONS, accio)) throw new ErrorPeticio(404, 'Petició desconeguda.')
    return Response.json(await modifica(accio, cos, identifica, clau), {
      headers: SENSE_MEMORIA_CAU,
    })
  }

  return async function servidor(peticio: Request): Promise<Response> {
    try {
      return await aten(peticio)
    } catch (error) {
      if (!(error instanceof ErrorPeticio)) console.error(error)
      const [estat, missatge] =
        error instanceof ErrorPeticio
          ? [error.estat, error.message]
          : [503, "El receptari compartit no respon. Torna-ho a provar d'aquí a una estona."]
      return Response.json({ error: missatge }, { status: estat, headers: SENSE_MEMORIA_CAU })
    }
  }
}

function codiIncorrecte() {
  return new ErrorPeticio(401, "Aquest codi no és vàlid. Revisa'l o demana'n un de nou.")
}
