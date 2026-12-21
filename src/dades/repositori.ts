import type { Categoria, DadesCategoria, DadesRecepta, DadesUnitat, Recepta, Unitat } from './tipus'

/** Operació rebutjada per una regla de l'app. El missatge es pot ensenyar tal qual a l'usuari. */
export class ErrorDades extends Error {}

/** Imatges acabades d'afegir al formulari, per identificador. */
export type FotosNoves = ReadonlyMap<string, Blob>

/**
 * Contracte de la capa de dades. Les pantalles només coneixen aquesta interfície, i no saben on es
 * guarden les dades. A la fase 5 n'hi haurà una altra implementació amb Supabase.
 */
export interface Repositori {
  /** Totes les receptes, ordenades per títol. */
  llistaReceptes(): Promise<Recepta[]>
  obteRecepta(id: string): Promise<Recepta | undefined>
  /**
   * Desa la recepta i, alhora, les fotos noves que fa servir: o es desa tot o no es desa res.
   * Falla amb `ErrorDades` si la categoria, alguna unitat o alguna foto ja no existeix, o si no hi
   * ha prou espai.
   */
  creaRecepta(dades: DadesRecepta, fotosNoves?: FotosNoves): Promise<Recepta>
  /**
   * Com `creaRecepta`; també falla si la recepta ja no existeix. Esborra les fotos que la recepta ha
   * deixat de fer servir.
   */
  actualitzaRecepta(id: string, dades: DadesRecepta, fotosNoves?: FotosNoves): Promise<Recepta>
  /** Esborra la recepta i les seves fotos. */
  esborraRecepta(id: string): Promise<void>
  obteFoto(id: string): Promise<Blob | undefined>

  /*
   * Configuració. Les receptes guarden l'identificador de la categoria i de les unitats: canviar un
   * nom es veu a totes. Crear i actualitzar fallen amb `ErrorDades` si el nom és buit o repetit;
   * esborrar, si alguna recepta fa servir l'element.
   * A la fase 5, només hi tindrà accés l'administrador.
   */
  llistaCategories(): Promise<Categoria[]>
  creaCategoria(dades: DadesCategoria): Promise<void>
  actualitzaCategoria(id: string, dades: DadesCategoria): Promise<void>
  /** Mou la categoria una posició amunt (-1) o avall (+1). */
  mouCategoria(id: string, direccio: -1 | 1): Promise<void>
  /** També falla amb `ErrorDades` si és l'única categoria que queda. */
  esborraCategoria(id: string): Promise<void>

  llistaUnitats(): Promise<Unitat[]>
  /** Una unitat nova no porta mai `conversio`. */
  creaUnitat(dades: DadesUnitat): Promise<void>
  actualitzaUnitat(id: string, dades: DadesUnitat): Promise<void>
  esborraUnitat(id: string): Promise<void>
}
