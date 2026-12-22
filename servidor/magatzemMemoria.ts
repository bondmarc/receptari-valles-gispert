import type { Magatzem } from './magatzem.js'

/** Magatzem per a les proves automàtiques. Es perd en acabar. */
export function creaMagatzemMemoria() {
  const textos = new Map<string, { text: string; marca: string }>()
  const fotos = new Map<string, Uint8Array<ArrayBuffer>>()
  let comptador = 0
  const nova = (text: string) => ({ text, marca: `m${++comptador}` })
  const magatzem: Magatzem = {
    async llegeixText(cami) {
      return textos.get(cami) ?? null
    },
    async escriuText(cami, text, marca) {
      if ((textos.get(cami)?.marca ?? null) !== marca) return false
      textos.set(cami, nova(text))
      return true
    },
    async copiaText(cami, text) {
      textos.set(cami, nova(text))
    },
    async llegeixFoto(cami) {
      return fotos.get(cami) ?? null
    },
    async escriuFoto(cami, bytes) {
      fotos.set(cami, bytes)
    },
    async esborraFotos(camins) {
      camins.forEach((cami) => fotos.delete(cami))
    },
  }
  return { magatzem, textos, fotos }
}
