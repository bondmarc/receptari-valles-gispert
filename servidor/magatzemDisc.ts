import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Magatzem } from './magatzem.js'

/** Magatzem per provar l'app en local (`npm run dev`): fitxers en una carpeta de l'ordinador. */
export function creaMagatzemDisc(carpeta: string): Magatzem {
  const llegeix = (cami: string) =>
    readFile(join(carpeta, cami)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null
      throw error
    })
  async function escriu(cami: string, contingut: string | Uint8Array) {
    await mkdir(dirname(join(carpeta, cami)), { recursive: true })
    await writeFile(join(carpeta, cami), contingut)
  }
  const marcaDe = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

  return {
    async llegeixText(cami) {
      const bytes = await llegeix(cami)
      return bytes && { text: bytes.toString('utf8'), marca: marcaDe(bytes) }
    },
    async escriuText(cami, text, marca) {
      const bytes = await llegeix(cami)
      if ((bytes && marcaDe(bytes)) !== marca) return false
      await escriu(cami, text)
      return true
    },
    copiaText: escriu,
    async llegeixFoto(cami) {
      const bytes = await llegeix(cami)
      return bytes && new Uint8Array(bytes)
    },
    escriuFoto: escriu,
    async esborraFotos(camins) {
      await Promise.all(camins.map((cami) => rm(join(carpeta, cami), { force: true })))
    },
  }
}
