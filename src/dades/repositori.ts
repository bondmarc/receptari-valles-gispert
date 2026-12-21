import type { Categoria, DadesRecepta, Recepta, Unitat } from './tipus'

/**
 * Contracte de la capa de dades. Les pantalles només coneixen aquesta interfície, i no saben on es
 * guarden les dades. A la fase 5 n'hi haurà una altra implementació amb Supabase.
 */
export interface Repositori {
  /** Totes les receptes, ordenades per títol. */
  llistaReceptes(): Promise<Recepta[]>
  obteRecepta(id: string): Promise<Recepta | undefined>
  creaRecepta(dades: DadesRecepta): Promise<Recepta>
  /** Falla si la recepta ja no existeix. */
  actualitzaRecepta(id: string, dades: DadesRecepta): Promise<Recepta>
  esborraRecepta(id: string): Promise<void>
  llistaCategories(): Promise<Categoria[]>
  llistaUnitats(): Promise<Unitat[]>
}
