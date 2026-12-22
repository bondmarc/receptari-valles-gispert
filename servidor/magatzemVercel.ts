import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob'
import type { Magatzem } from './magatzem.js'

const UN_ANY = 365 * 24 * 60 * 60

/**
 * Magatzem de l'app publicada. Les fotos no canvien mai i poden sortir de la memòria cau de Vercel,
 * que no gasta operacions del pla gratuït. Les dades es llegeixen sempre de l'origen.
 */
export const magatzemVercel: Magatzem = {
  async llegeixText(cami) {
    const resposta = await get(cami, { access: 'private', useCache: false })
    if (resposta?.statusCode !== 200) return null
    return {
      text: await new Response(resposta.stream).text(),
      // Si la resposta arriba comprimida, la marca pot portar el prefix «W/», que no serveix per escriure.
      marca: resposta.blob.etag.replace(/^W\//, ''),
    }
  },

  async escriuText(cami, text, marca) {
    try {
      await put(cami, text, {
        access: 'private',
        contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(marca === null ? { allowOverwrite: false } : { ifMatch: marca }),
      })
      return true
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false
      // Dues persones han creat el receptari alhora: guanya la primera.
      if (marca === null && (await this.llegeixText(cami))) return false
      throw error
    }
  },

  async copiaText(cami, text) {
    await put(cami, text, {
      access: 'private',
      contentType: 'application/json',
      cacheControlMaxAge: 60,
      allowOverwrite: true,
    })
  },

  async llegeixFoto(cami) {
    const resposta = await get(cami, { access: 'private' })
    if (resposta?.statusCode !== 200) return null
    return new Uint8Array(await new Response(resposta.stream).arrayBuffer())
  },

  async escriuFoto(cami, bytes) {
    await put(cami, Buffer.from(bytes), {
      access: 'private',
      contentType: 'image/jpeg',
      cacheControlMaxAge: UN_ANY,
      allowOverwrite: true,
    })
  },

  async esborraFotos(camins) {
    if (camins.length > 0) await del(camins)
  },
}
