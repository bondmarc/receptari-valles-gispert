import { ErrorPeticio } from '../servidor/errors.js'
import { magatzemVercel } from '../servidor/magatzemVercel.js'
import { creaServidor } from '../servidor/servidor.js'

/*
 * Punt d'entrada del servidor a Vercel. Els `import` del servidor han de portar «.js»: Vercel no els
 * troba sense l'extensió, encara que les proves en local funcionin.
 */

const { BLOB_STORE_ID, BLOB_READ_WRITE_TOKEN, CODI_ADMINISTRADOR, VERCEL_ENV } = process.env

const servidor = creaServidor({
  magatzem: magatzemVercel,
  clau: CODI_ADMINISTRADOR,
  carpeta: VERCEL_ENV === 'production' ? 'produccio' : 'prova',
})

export default {
  fetch(peticio: Request): Response | Promise<Response> {
    if (!BLOB_STORE_ID && !BLOB_READ_WRITE_TOKEN) {
      const { estat, message } = new ErrorPeticio(
        503,
        "El receptari compartit encara no està configurat: falta connectar l'espai de dades (Blob) a Vercel.",
      )
      return Response.json({ error: message }, { status: estat })
    }
    return servidor(peticio)
  },
}
