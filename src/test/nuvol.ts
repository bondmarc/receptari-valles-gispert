import type { Usuari } from '../dades/protocol'
import type { Repositori } from '../dades/repositori'
import { creaRepositoriNuvol, type Envia } from '../dades/repositoriNuvol'
import { creaMagatzemMemoria } from '../../servidor/magatzemMemoria.js'
import { creaServidor } from '../../servidor/servidor.js'

export const CLAU = 'cinc paraules amb çedilla i accents: pèsol'

/** Un «dispositiu»: el repositori de l'app, connectat al servidor de prova. */
export interface Dispositiu extends Repositori {
  nomBase: string
}

/**
 * Receptari compartit de prova: el servidor de veritat, amb les dades en memòria. Les proves de
 * l'app passen per tot el camí, tret d'internet i de Vercel.
 */
export function creaNuvol() {
  const memoria = creaMagatzemMemoria()
  const servidor = creaServidor({ magatzem: memoria.magatzem, clau: CLAU, carpeta: 'prova' })
  /** Es pot canviar per simular talls: rep la petició i la funció que la respon. */
  const xarxa = { connectada: true, peticions: [] as string[] }
  const envia: Envia = async (adreca, { signal, ...opcions }) => {
    void signal
    if (!xarxa.connectada) throw new TypeError('Failed to fetch')
    xarxa.peticions.push(adreca)
    return servidor(new Request(new URL(adreca, 'http://prova'), opcions))
  }
  const dispositiu = (nomBase: string = crypto.randomUUID(), per: Envia = envia): Dispositiu => ({
    ...creaRepositoriNuvol({ nomBase, envia: per }),
    nomBase,
  })
  return {
    ...memoria,
    xarxa,
    envia,
    servidor,
    dispositiu,
    async administrador(): Promise<Dispositiu> {
      const nou = dispositiu()
      await nou.entra(CLAU)
      return nou
    },
    /** Crea un usuari i li obre un dispositiu. */
    async usuari(admin: Repositori, nom: string, rol: Usuari['rol']) {
      const codi = await admin.creaUsuari({ nom, rol })
      const nou = dispositiu()
      await nou.entra(codi)
      return { codi, repositori: nou }
    },
  }
}

/** Els primers bytes són els d'un JPEG: el servidor no accepta cap altre format. */
export const jpeg = (text: string) =>
  new Blob([new Uint8Array([0xff, 0xd8]), text], { type: 'image/jpeg' })

export const textJpeg = async (blob: Blob | undefined) =>
  blob && new TextDecoder().decode((await blob.arrayBuffer()).slice(2))
