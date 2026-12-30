import type { Categoria, DadesRecepta, Recepta, Unitat } from './tipus.js'

/*
 * El que s'envien l'app i el servidor. Ho fan servir tots dos: qualsevol canvi aquí s'ha de fer a
 * les dues bandes. Una app oberta amb la versió anterior pot parlar una estona amb el servidor nou.
 */

export const ROLS = ['administrador', 'editor', 'autor'] as const
/**
 * administrador: ho pot fer tot i és l'únic que esborra. editor: crea i corregeix qualsevol recepta.
 * autor: crea i només corregeix les seves.
 */
export type Rol = (typeof ROLS)[number]

export interface Usuari {
  id: string
  nom: string
  rol: Rol
  /** Fals si l'administrador li ha anul·lat el codi. Es conserva per saber de qui són les receptes. */
  actiu: boolean
}

export type DadesUsuari = Pick<Usuari, 'nom' | 'rol'>

/** Identificador fix de l'administrador. */
export const ID_ADMINISTRADOR = 'admin'

/** Fins on arriba la còpia que té el dispositiu. */
export interface Posicio {
  /** Canvia si al servidor es comença de zero: llavors la còpia s'ha de refer sencera. */
  base: string | null
  versio: number
}

/** Canvis que li falten al dispositiu. Totes les respostes del servidor en porten. */
export interface Canvis {
  base: string
  versio: number
  /** Cert si porta totes les dades: el que hi hagi al dispositiu i no surti aquí s'ha d'esborrar. */
  complet: boolean
  jo: Usuari
  receptes: Recepta[]
  esborrades: string[]
  categories: Categoria[]
  unitats: Unitat[]
  usuaris: Usuari[]
  /** Quan es va baixar l'última còpia de seguretat. Només ho rep l'administrador. */
  copiaEl?: string
}

export interface FotoEnviada {
  id: string
  /** El JPEG, en base64. */
  base64: string
}

/** Una recepta per desar. */
export interface Enviament {
  id: string
  dades: DadesRecepta
  /** Versió que s'ha modificat, o `null` si és nova. Evita trepitjar els canvis d'una altra persona. */
  versioBase: number | null
  /** Data original, si la recepta ja existia fora del receptari compartit. */
  creadaEl?: string
  /** De qui és. Només ho pot dir l'administrador, en recuperar una còpia de seguretat. */
  autorId?: string
}

export interface Resposta {
  canvis: Canvis
  /** Codi d'accés acabat de crear. Només es veu aquesta vegada: el servidor no el guarda. */
  codi?: string
}

/**
 * Versió de les receptes que entén l'app. S'envia en desar-ne i augmenta quan s'hi afegeix un camp:
 * una app antiga l'esborraria sense saber-ho. 2: ajustos d'Airfryer.
 */
export const FORMAT_RECEPTES = 2

/** Mida màxima, en caràcters, de les fotos d'un enviament. Vercel no admet més de 4,5 MB en total. */
export const MIDA_LOT = 3_000_000
