import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto'

/*
 * Codis d'accés. El de l'administrador el tria ell i és a la configuració de Vercel. Els de la
 * família els crea el servidor: dotze caràcters a l'atzar i quatre de control. El control permet
 * rebutjar un codi inventat sense llegir les dades, i així ningú no pot gastar el límit gratuït de
 * Vercel provant codis. El servidor no guarda els codis, només una empremta que no es pot desfer.
 */

/** Sense 0, o, 1, i, l: es confonen en llegir-los o dictar-los. */
const LLETRES = '23456789abcdefghjkmnpqrstuvwxyz'
const LLARG = 12
const CONTROL = 4

export const LLARG_MINIM_ADMINISTRADOR = 20

const netejaFrase = (codi: string) => codi.normalize('NFC').trim()
const netejaCodi = (codi: string) => codi.toLowerCase().replace(/[^0-9a-z]/g, '')

function control(cos: string, clau: string): string {
  const bytes = createHmac('sha256', clau).update(`control:${cos}`).digest()
  return [...bytes.subarray(0, CONTROL)].map((byte) => LLETRES[byte % LLETRES.length]).join('')
}

const resum = (text: string) => createHash('sha256').update(text).digest()

export function esAdministrador(codi: string, clau: string): boolean {
  return timingSafeEqual(resum(netejaFrase(codi)), resum(netejaFrase(clau)))
}

/** Codi nou, en grups de quatre: «ab3d-…». */
export function creaCodi(clau: string): string {
  const cos = Array.from({ length: LLARG }, () => LLETRES[randomInt(LLETRES.length)]).join('')
  return (cos + control(cos, netejaFrase(clau))).match(/.{4}/g)!.join('-')
}

/** Empremta del codi, o `null` si no pot ser un codi creat per aquest servidor. */
export function empremtaDe(codi: string, clau: string): string | null {
  const net = netejaCodi(codi)
  const cos = net.slice(0, LLARG)
  if (net.length !== LLARG + CONTROL || net.slice(LLARG) !== control(cos, netejaFrase(clau)))
    return null
  return createHmac('sha256', netejaFrase(clau)).update(`codi:${net}`).digest('hex')
}
