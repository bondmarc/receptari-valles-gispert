/*
 * Fitxers ZIP sense comprimir, per a les còpies de seguretat. Es poden obrir amb qualsevol ordinador.
 * Les fotos ja són comprimides, i així no cal cap llibreria.
 */

export interface FitxerZip {
  nom: string
  contingut: Blob
}

const CAPCALERA = 0x04034b50
const CENTRAL = 0x02014b50
const FINAL = 0x06054b50
const LLARG_FINAL = 22
/** Els noms dels fitxers són en UTF-8. */
const UTF8 = 0x0800

const TAULA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let valor = n
  for (let i = 0; i < 8; i++) valor = valor & 1 ? (valor >>> 1) ^ 0xedb88320 : valor >>> 1
  return valor
})

/** Suma de control que porta cada fitxer d'un ZIP, per saber si s'ha fet malbé. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (crc >>> 8) ^ TAULA_CRC[(crc ^ byte) & 0xff]
  return (crc ^ 0xffffffff) >>> 0
}

const bytesDe = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer())

/** Escriu nombres seguits, de menys a més pes: parelles de valor i bytes que ocupa. */
function nombres(...camps: [valor: number, mida: 2 | 4][]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(camps.reduce((total, [, mida]) => total + mida, 0))
  const vista = new DataView(bytes.buffer)
  let lloc = 0
  for (const [valor, mida] of camps) {
    if (mida === 2) vista.setUint16(lloc, valor, true)
    else vista.setUint32(lloc, valor, true)
    lloc += mida
  }
  return bytes
}

export async function creaZip(fitxers: FitxerZip[], data: Date): Promise<Blob> {
  const hora = (data.getHours() << 11) | (data.getMinutes() << 5) | (data.getSeconds() >> 1)
  const dia = ((data.getFullYear() - 1980) << 9) | ((data.getMonth() + 1) << 5) | data.getDate()
  const parts: BlobPart[] = []
  const index: Uint8Array<ArrayBuffer>[] = []
  let lloc = 0
  for (const { nom, contingut } of fitxers) {
    const bytesNom = new Uint8Array(new TextEncoder().encode(nom))
    const mida = contingut.size
    const comuns = nombres(
      [20, 2],
      [UTF8, 2],
      [0, 2],
      [hora, 2],
      [dia, 2],
      [crc32(await bytesDe(contingut)), 4],
      [mida, 4],
      [mida, 4],
      [bytesNom.length, 2],
      [0, 2],
    )
    parts.push(nombres([CAPCALERA, 4]), comuns, bytesNom, contingut)
    index.push(
      nombres([CENTRAL, 4], [20, 2]),
      comuns,
      nombres([0, 2], [0, 2], [0, 2], [0, 4], [lloc, 4]),
      bytesNom,
    )
    lloc += 4 + comuns.length + bytesNom.length + mida
  }
  const midaIndex = index.reduce((total, tros) => total + tros.length, 0)
  const final = nombres(
    [FINAL, 4],
    [0, 2],
    [0, 2],
    [fitxers.length, 2],
    [fitxers.length, 2],
    [midaIndex, 4],
    [lloc, 4],
    [0, 2],
  )
  return new Blob([...parts, ...index, final], { type: 'application/zip' })
}

/**
 * Llegeix un ZIP creat per `creaZip`. Retorna una funció per obtenir cada fitxer, que falla si està
 * malmès. Falla si no és un ZIP o si està comprimit.
 */
export async function llegeixZip(
  zip: Blob,
): Promise<{ noms: string[]; obre: (nom: string) => Promise<Blob | undefined> }> {
  const cua = await bytesDe(zip.slice(Math.max(0, zip.size - LLARG_FINAL)))
  const final = new DataView(cua.buffer)
  if (cua.length < LLARG_FINAL || final.getUint32(0, true) !== FINAL)
    throw new Error('No és un ZIP.')
  const midaIndex = final.getUint32(12, true)
  const iniciIndex = final.getUint32(16, true)
  const index = await bytesDe(zip.slice(iniciIndex, iniciIndex + midaIndex))
  const vista = new DataView(index.buffer)
  const entrades = new Map<string, { crc: number; mida: number; lloc: number }>()
  for (let i = 0; i < index.length;) {
    if (vista.getUint32(i, true) !== CENTRAL || vista.getUint16(i + 10, true) !== 0)
      throw new Error('ZIP comprimit o malmès.')
    const llargNom = vista.getUint16(i + 28, true)
    entrades.set(new TextDecoder().decode(index.subarray(i + 46, i + 46 + llargNom)), {
      crc: vista.getUint32(i + 16, true),
      mida: vista.getUint32(i + 24, true),
      lloc: vista.getUint32(i + 42, true),
    })
    i += 46 + llargNom + vista.getUint16(i + 30, true) + vista.getUint16(i + 32, true)
  }
  return {
    noms: [...entrades.keys()],
    async obre(nom) {
      const entrada = entrades.get(nom)
      if (!entrada) return undefined
      const { crc, mida, lloc } = entrada
      const capcalera = new DataView(await zip.slice(lloc, lloc + 30).arrayBuffer())
      const inici = lloc + 30 + capcalera.getUint16(26, true) + capcalera.getUint16(28, true)
      const contingut = zip.slice(inici, inici + mida)
      if (crc32(await bytesDe(contingut)) !== crc) throw new Error(`Fitxer malmès: ${nom}`)
      return contingut
    },
  }
}
