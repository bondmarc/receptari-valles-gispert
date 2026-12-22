import { Readable } from 'node:stream'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { creaMagatzemDisc } from './magatzemDisc.js'
import { creaServidor } from './servidor.js'

const CARPETA = '.dades-locals'
/** Només serveix en local. A l'app publicada, el codi és a la configuració de Vercel. */
const CODI_DE_PROVA = 'administrador-de-prova-local'

/**
 * Fa que `npm run dev` i `npm run preview` tinguin el mateix servidor que l'app publicada, amb les
 * dades en una carpeta de l'ordinador. Mai no toquen les dades de veritat.
 */
export function servidorLocal(): Plugin {
  function afegeix(rutes: Connect.Server, arrel: string) {
    const clau = loadEnv('', arrel, 'CODI_').CODI_ADMINISTRADOR || CODI_DE_PROVA
    const servidor = creaServidor({
      magatzem: creaMagatzemDisc(`${arrel}/${CARPETA}`),
      clau,
      carpeta: 'local',
    })
    rutes.use('/api', (peticio, resposta, seguent) => {
      const { method = 'GET', headers } = peticio
      const cos = method === 'GET' ? undefined : Readable.toWeb(peticio)
      servidor(
        new Request(new URL(peticio.originalUrl ?? '/', 'http://localhost'), {
          method,
          headers: { authorization: headers.authorization ?? '' },
          body: cos as ReadableStream | undefined,
          duplex: 'half',
        } as RequestInit),
      )
        .then(async (creada) => {
          resposta.writeHead(creada.status, Object.fromEntries(creada.headers))
          resposta.end(Buffer.from(await creada.arrayBuffer()))
        })
        .catch(seguent)
    })
  }
  return {
    name: 'servidor-local',
    configureServer: ({ middlewares, config }) => afegeix(middlewares, config.root),
    configurePreviewServer: ({ middlewares, config }) => afegeix(middlewares, config.root),
  }
}
