export interface Categoria {
  id: string
  nom: string
  ordre: number
}

export interface Unitat {
  id: string
  nom: string
  /** Forma plural («cullerades»). Si no n'hi ha, es fa servir sempre `nom` («kg»). */
  plural?: string
  ordre: number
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
}

/** El que omple l'usuari al formulari. */
export interface DadesRecepta {
  titol: string
  categoriaId: string
  persones: number
  dificultat: number
  ingredients: Ingredient[]
  passos: Pas[]
}

/** La recepta desada: les dades més el que hi afegeix el magatzem. */
export interface Recepta extends DadesRecepta {
  id: string
  /** Dates en format ISO 8601. */
  creadaEl: string
  modificadaEl: string
}
