/** El que omple l'usuari en configurar una categoria. */
export interface DadesCategoria {
  nom: string
}

export interface Categoria extends DadesCategoria {
  id: string
  ordre: number
}

/** El que omple l'usuari en configurar una unitat. */
export interface DadesUnitat {
  nom: string
  /** Forma plural («cullerades»). Si no n'hi ha, es fa servir sempre `nom` («kg»). */
  plural?: string
}

export interface Unitat extends DadesUnitat {
  id: string
  ordre: number
  /** Només la porten g, kg, ml i L. Una unitat sense `conversio` no es converteix mai. */
  conversio?: Conversio
}

/** Dues unitats de la mateixa família es poden convertir l'una en l'altra (fase 4). */
export interface Conversio {
  familia: 'massa' | 'volum'
  /** Quantes unitats base (g o ml) són una unitat d'aquestes: 1 per a g, 1000 per a kg. */
  factor: number
}

export interface Ingredient {
  id: string
  nom: string
  /** `null` vol dir «sense quantitat» (per exemple, sal al gust). */
  quantitat: number | null
  /** `null` vol dir que no porta unitat (per exemple, 3 ous). */
  unitatId: string | null
}

export interface Pas {
  id: string
  text: string
  /** Només a les receptes de Thermomix, i només si el pas porta algun ajust. */
  thermomix?: AjustThermomix
  /** El mateix, a les receptes d'Airfryer. */
  airfryer?: AjustAirfryer
}

/** Com s'ha de posar l'Airfryer en un pas. El que no s'ha indicat no hi és. */
export interface AjustAirfryer {
  /** En graus. */
  temperatura?: number
  minuts?: number
  /** Què s'ha de fer a mitja cocció. */
  meitat?: 'sacsejar' | 'girar'
  preescalfar?: true
  programa?: 'aire' | 'grill' | 'forn' | 'rostir' | 'escalfar' | 'deshidratar'
}

/** Com s'ha de posar la Thermomix en un pas. El que no s'ha indicat no hi és. */
export interface AjustThermomix {
  velocitat?: 'cullera' | number
  segons?: number
  /** En graus. */
  temperatura?: number | 'varoma'
  girInvers?: true
}

/** Tipus de recepta segons l'aparell. És a part de la categoria. */
export type Tipologia = 'normal' | 'thermomix' | 'airfryer'

/** La foto del plat es desa en dues mides. Cada identificador porta a una imatge. */
export interface FotoPlat {
  id: string
  /** Còpia petita per a la llista de receptes. */
  miniaturaId: string
}

/** El que omple l'usuari al formulari. */
export interface DadesRecepta {
  /** Les receptes d'abans del 2026-12-28 no el porten: són normals (vegeu `tipologiaDe`). */
  tipologia?: Tipologia
  titol: string
  categoriaId: string
  persones: number
  dificultat: number
  ingredients: Ingredient[]
  passos: Pas[]
  /** Les receptes sense foto, com les d'abans de la fase 3, no porten aquest camp. */
  foto?: FotoPlat
}

/** La recepta desada: les dades més el que hi afegeix el magatzem. */
export interface Recepta extends DadesRecepta {
  id: string
  /** Dates en format ISO 8601. */
  creadaEl: string
  modificadaEl: string
  /** Usuari que la va crear. Les receptes d'abans de la fase 5 no porten aquest camp ni el següent. */
  autorId?: string
  /** Versió del receptari compartit en què es va canviar per última vegada. */
  versio?: number
}
