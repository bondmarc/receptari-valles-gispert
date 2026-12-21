/*
 * Reducció de les fotos abans de desar-les. Es fa al dispositiu mateix, amb el navegador. El
 * resultat és sempre un JPEG nou: no conserva la ubicació ni altres dades de la foto original.
 */

export interface Mida {
  /** Píxels del costat més llarg, com a màxim. */
  costat: number
  /** Pes objectiu en bytes. S'abaixa la qualitat fins a arribar-hi o fins a la mínima. */
  pes: number
}

export const MIDA_PLAT: Mida = { costat: 1200, pes: 200_000 }
export const MIDA_MINIATURA: Mida = { costat: 400, pes: 30_000 }
export const MIDA_PAS: Mida = { costat: 600, pes: 60_000 }

const QUALITATS = [0.82, 0.74, 0.66, 0.58, 0.5]

/** Mides finals mantenint la proporció. Una foto petita no s'amplia mai. */
export function midaReduida(amplada: number, alcada: number, costat: number): [number, number] {
  const escala = Math.min(1, costat / Math.max(amplada, alcada))
  return [Math.max(1, Math.round(amplada * escala)), Math.max(1, Math.round(alcada * escala))]
}

function comprimeix(llenc: HTMLCanvasElement, qualitat: number): Promise<Blob> {
  return new Promise((resol, rebutja) => {
    llenc.toBlob(
      (blob) => (blob ? resol(blob) : rebutja(new Error("No s'ha pogut comprimir la foto."))),
      'image/jpeg',
      qualitat,
    )
  })
}

async function dibuixa(imatge: HTMLImageElement, { costat, pes }: Mida): Promise<Blob> {
  const llenc = document.createElement('canvas')
  const [amplada, alcada] = midaReduida(imatge.naturalWidth, imatge.naturalHeight, costat)
  llenc.width = amplada
  llenc.height = alcada
  const context = llenc.getContext('2d')
  if (!context) throw new Error('El navegador no pot dibuixar la foto.')
  // El JPEG no té transparència: sense això, el fons d'un PNG transparent sortiria negre.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, amplada, alcada)
  context.imageSmoothingQuality = 'high'
  context.drawImage(imatge, 0, 0, amplada, alcada)

  let blob = await comprimeix(llenc, QUALITATS[0])
  for (const qualitat of QUALITATS.slice(1)) {
    if (blob.size <= pes) break
    blob = await comprimeix(llenc, qualitat)
  }
  return blob
}

/** Retorna una còpia reduïda per a cada mida. Falla si el navegador no sap obrir la imatge. */
export async function redueix(fitxer: Blob, mides: Mida[]): Promise<Blob[]> {
  const url = URL.createObjectURL(fitxer)
  try {
    const imatge = new Image()
    imatge.src = url
    await imatge.decode()
    const reduides: Blob[] = []
    for (const mida of mides) reduides.push(await dibuixa(imatge, mida))
    return reduides
  } finally {
    URL.revokeObjectURL(url)
  }
}
