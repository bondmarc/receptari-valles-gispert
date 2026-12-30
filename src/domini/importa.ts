import type { Enviament, Usuari } from '../dades/protocol'
import type { Origen } from '../dades/receptesLocals'
import { ErrorDades, type Repositori } from '../dades/repositori'
import type { DadesRecepta, Recepta, Unitat } from '../dades/tipus'
import { clau } from './configuracio'
import { tipologiaDe } from './tipologia'

/*
 * Incorporar receptes de fora al receptari compartit: les que hi havia en un dispositiu abans de la
 * fase 5 o les d'una còpia de seguretat. Les categories i les unitats es relacionen amb les que ja
 * hi ha i, si en falta alguna, es crea.
 */

export interface Importacio {
  origen: Origen
  /** Usuaris que hi havia a la còpia de seguretat, per saber de qui és cada recepta. */
  usuaris?: Usuari[]
  /**
   * Cert si l'origen és una còpia del receptari compartit: el mateix identificador vol dir el mateix
   * element, encara que ara tingui un altre nom. En un dispositiu, en canvi, mana el nom.
   */
  esCopia: boolean
}

type AmbNom = Pick<Unitat, 'id' | 'nom' | 'plural' | 'conversio'>

function trobaEquivalent<T extends AmbNom>(
  element: AmbNom,
  compartits: T[],
  esCopia: boolean,
): T | undefined {
  const mateixId = esCopia ? compartits.find((altre) => altre.id === element.id) : undefined
  const mateixNom = compartits.find((altre) =>
    [altre.nom, altre.plural ?? ''].some((nom) => clau(nom) === clau(element.nom)),
  )
  // «g» i «grams» són la mateixa unitat si es converteixen igual.
  const { conversio } = element
  const mateixaConversio =
    conversio &&
    compartits.find(
      (altre) =>
        altre.conversio?.familia === conversio.familia &&
        altre.conversio.factor === conversio.factor,
    )
  return mateixId ?? mateixNom ?? mateixaConversio
}

/** Elements que fan servir les receptes, sense repetir i en l'ordre de l'origen. */
const enUs = <T extends AmbNom>(elements: T[], ids: (string | null)[]) =>
  elements.filter(({ id }) => ids.includes(id))

/** Retorna l'identificador compartit de cada element. Crea els que falten si és l'administrador. */
async function relaciona(
  elements: AmbNom[],
  llegeix: () => Promise<AmbNom[]>,
  crea: (element: AmbNom) => Promise<void>,
  { esCopia }: Importacio,
  repositori: Repositori,
  que: string,
): Promise<Map<string, string>> {
  const relacio = new Map<string, string>()
  for (const element of elements) {
    let trobat = trobaEquivalent(element, await llegeix(), esCopia)
    if (!trobat) {
      if (repositori.situacio().jo?.rol !== 'administrador')
        throw new ErrorDades(
          `El receptari compartit no té la ${que} «${element.nom}». Demana a l'administrador que l'afegeixi.`,
        )
      await crea(element)
      trobat = trobaEquivalent(element, await llegeix(), esCopia)
    }
    if (trobat) relacio.set(element.id, trobat.id)
  }
  return relacio
}

const ID_DESCONEGUT = 'desconegut'

/** Desa al receptari compartit les receptes triades. Retorna quantes han quedat sense foto. */
export async function importaReceptes(
  repositori: Repositori,
  importacio: Importacio,
  triades: Recepta[],
  onProgres?: (fetes: number) => void,
): Promise<{ senseFoto: number }> {
  const { origen, usuaris = [], esCopia } = importacio
  const categories = await relaciona(
    enUs(
      origen.categories,
      triades.map((recepta) => recepta.categoriaId),
    ),
    () => repositori.llistaCategories(),
    ({ nom }) => repositori.creaCategoria({ nom }),
    importacio,
    repositori,
    'categoria',
  )
  const unitats = await relaciona(
    enUs(
      origen.unitats,
      triades.flatMap((recepta) => recepta.ingredients.map((i) => i.unitatId)),
    ),
    () => repositori.llistaUnitats(),
    ({ nom, plural }) => repositori.creaUnitat({ nom, plural }),
    importacio,
    repositori,
    'unitat',
  )
  const compartides = new Map((await repositori.llistaReceptes()).map((r) => [r.id, r]))
  const usuarisCompartits = await repositori.llistaUsuaris()
  const autorDe = (id: string | undefined) => {
    const nom = usuaris.find((usuari) => usuari.id === id)?.nom
    return (
      usuarisCompartits.find((usuari) => usuari.id === id) ??
      usuarisCompartits.find((usuari) => nom && clau(usuari.nom) === clau(nom))
    )?.id
  }

  let senseFoto = 0
  const enviaments: Enviament[] = []
  for (const recepta of triades) {
    const { foto } = recepta
    const hiEs = !foto || (await Promise.all([foto.id, foto.miniaturaId].map(origen.obteFoto)))
    const ambFoto = hiEs === true || hiEs.every(Boolean)
    if (!ambFoto) senseFoto++
    const dades: DadesRecepta = {
      tipologia: tipologiaDe(recepta),
      titol: recepta.titol,
      categoriaId: categories.get(recepta.categoriaId) ?? ID_DESCONEGUT,
      persones: recepta.persones,
      dificultat: recepta.dificultat,
      ingredients: recepta.ingredients.map((ingredient) => ({
        ...ingredient,
        unitatId: ingredient.unitatId && (unitats.get(ingredient.unitatId) ?? ID_DESCONEGUT),
      })),
      passos: recepta.passos,
      ...(foto && ambFoto && { foto }),
    }
    enviaments.push({
      id: recepta.id,
      dades,
      versioBase: compartides.get(recepta.id)?.versio ?? null,
      creadaEl: recepta.creadaEl,
      ...(esCopia && { autorId: autorDe(recepta.autorId) }),
    })
  }
  await repositori.desaReceptes(enviaments, origen.obteFoto, onProgres)
  return { senseFoto }
}

/** Compara el que es veu d'una recepta, sense dates, versions ni autor. */
export function mateixContingut(a: Recepta, b: Recepta): boolean {
  const contingut = (r: Recepta) =>
    JSON.stringify([
      tipologiaDe(r),
      r.titol,
      r.categoriaId,
      r.persones,
      r.dificultat,
      r.ingredients.map((i) => [i.nom, i.quantitat, i.unitatId]),
      r.passos.map(({ text, thermomix, airfryer }) => [
        text,
        thermomix?.velocitat,
        thermomix?.segons,
        thermomix?.temperatura,
        thermomix?.girInvers,
        airfryer?.temperatura,
        airfryer?.minuts,
        airfryer?.meitat,
        airfryer?.preescalfar,
        airfryer?.programa,
      ]),
      r.foto?.id,
    ])
  return contingut(a) === contingut(b)
}
