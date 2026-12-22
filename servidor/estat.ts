import { randomUUID } from 'node:crypto'
import { ID_ADMINISTRADOR, type Usuari } from '../src/dades/protocol.js'
import type { Categoria, Recepta, Unitat } from '../src/dades/tipus.js'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from '../src/dades/valorsInicials.js'

/*
 * Totes les dades del receptari, tret de les fotos, van en un sol fitxer. Així, cada canvi es desa
 * sencer o no es desa, i obrir l'app només gasta una operació del límit gratuït de Vercel.
 */

export interface ReceptaDesada extends Recepta {
  autorId: string
  versio: number
}

export interface UsuariDesat extends Usuari {
  /** Vegeu `codis.ts`. L'administrador no en té: el seu codi és a la configuració de Vercel. */
  empremta?: string
}

export interface Estat {
  /** Versió del format d'aquest fitxer. */
  format: 1
  base: string
  /** Augmenta en un amb cada canvi. */
  versio: number
  receptes: ReceptaDesada[]
  /** Receptes esborrades, perquè els dispositius sàpiguen que les han de treure. */
  esborrades: { id: string; versio: number }[]
  categories: Categoria[]
  unitats: Unitat[]
  usuaris: UsuariDesat[]
  /** Quan es va baixar l'última còpia de seguretat. */
  copiaEl?: string
  /** Dia de l'últim canvi (2026-12-22). Serveix per guardar una còpia interna al dia. */
  darrerCanvi?: string
}

export function estatInicial(): Estat {
  return {
    format: 1,
    base: randomUUID(),
    versio: 1,
    receptes: [],
    esborrades: [],
    categories: structuredClone(CATEGORIES_INICIALS),
    unitats: structuredClone(UNITATS_INICIALS),
    usuaris: [{ id: ID_ADMINISTRADOR, nom: 'Administrador', rol: 'administrador', actiu: true }],
  }
}

/** Identificadors de totes les fotos que fa servir alguna recepta. */
export function fotosEnUs({ receptes }: Estat): Set<string> {
  return new Set(receptes.flatMap(({ foto }) => (foto ? [foto.id, foto.miniaturaId] : [])))
}
