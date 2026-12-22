import type { Usuari } from '../dades/protocol'
import { ErrorDades, type Repositori } from '../dades/repositori'
import type { Categoria, Recepta, Unitat } from '../dades/tipus'
import type { Importacio } from './importa'
import { creaZip, llegeixZip, type FitxerZip } from './zip'

/*
 * Còpia de seguretat: un ZIP amb «receptari.json» i la carpeta «fotos». Els codis d'accés no hi són:
 * ni tan sols l'app els sap.
 */

const FORMAT = 'receptari-valles-gispert'
const FITXER_DADES = 'receptari.json'
const camiFoto = (id: string) => `fotos/${id}.jpg`

interface Contingut {
  format: typeof FORMAT
  versio: 1
  creadaEl: string
  receptes: Recepta[]
  categories: Categoria[]
  unitats: Unitat[]
  usuaris: Usuari[]
}

export interface CopiaCreada {
  nom: string
  fitxer: Blob
  receptes: number
  /** Fotos que no s'han pogut llegir i que, per tant, no hi són. */
  fotosPerdudes: number
}

export async function creaCopia(repositori: Repositori, ara = new Date()): Promise<CopiaCreada> {
  const [receptes, categories, unitats, usuaris] = await Promise.all([
    repositori.llistaReceptes(),
    repositori.llistaCategories(),
    repositori.llistaUnitats(),
    repositori.llistaUsuaris(),
  ])
  const contingut: Contingut = {
    format: FORMAT,
    versio: 1,
    creadaEl: ara.toISOString(),
    receptes,
    categories,
    unitats,
    usuaris,
  }
  const fitxers: FitxerZip[] = [
    { nom: FITXER_DADES, contingut: new Blob([JSON.stringify(contingut, null, 2)]) },
  ]
  let fotosPerdudes = 0
  for (const { foto } of receptes) {
    for (const id of foto ? [foto.id, foto.miniaturaId] : []) {
      const blob = await repositori.obteFoto(id).catch(() => undefined)
      if (blob) fitxers.push({ nom: camiFoto(id), contingut: blob })
      else fotosPerdudes++
    }
  }
  const dia = [ara.getFullYear(), ara.getMonth() + 1, ara.getDate()]
    .map((nombre) => String(nombre).padStart(2, '0'))
    .join('-')
  return {
    nom: `receptari-${dia}.zip`,
    fitxer: await creaZip(fitxers, ara),
    receptes: receptes.length,
    fotosPerdudes,
  }
}

export async function obreCopia(fitxer: Blob): Promise<Importacio & { creadaEl: string }> {
  try {
    const zip = await llegeixZip(fitxer)
    const dades = await zip.obre(FITXER_DADES)
    const contingut = JSON.parse((await dades?.text()) ?? '') as Contingut
    if (contingut.format !== FORMAT || contingut.versio !== 1) throw new Error('Un altre format.')
    const { creadaEl, receptes, categories, unitats, usuaris } = contingut
    return {
      creadaEl,
      usuaris,
      esCopia: true,
      origen: {
        receptes,
        categories,
        unitats,
        async obteFoto(id) {
          const foto = await zip.obre(camiFoto(id))
          return foto && new Blob([foto], { type: 'image/jpeg' })
        },
      },
    }
  } catch (error) {
    console.error(error)
    throw new ErrorDades(
      "Aquest fitxer no és una còpia de seguretat del receptari o s'ha fet malbé. Tria el fitxer «receptari-….zip», sense descomprimir.",
    )
  }
}

const UN_MES = 30 * 24 * 60 * 60 * 1000

/** Text de l'avís per a l'administrador, o `null` si la còpia és prou recent. */
export function avisCopia(copiaEl: string | null, receptes: number, ara = Date.now()) {
  if (receptes === 0) return null
  if (copiaEl === null) return 'Encara no has fet cap còpia de seguretat del receptari.'
  return ara - Date.parse(copiaEl) > UN_MES
    ? "Fa més d'un mes que no fas cap còpia de seguretat."
    : null
}
