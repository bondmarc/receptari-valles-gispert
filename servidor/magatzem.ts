/** On el servidor guarda els fitxers: Vercel Blob a l'app publicada, el disc o la memòria a les proves. */
export interface Magatzem {
  /** Llegeix sempre l'última versió. `marca` identifica el contingut exacte que s'ha llegit. */
  llegeixText(cami: string): Promise<{ text: string; marca: string } | null>
  /**
   * Escriu només si el fitxer encara és el de la `marca` (o si no existeix, amb `null`). Retorna fals,
   * sense escriure res, si mentrestant algú altre l'ha canviat.
   */
  escriuText(cami: string, text: string, marca: string | null): Promise<boolean>
  /** Escriu una còpia encara que ja n'hi hagi una altra amb el mateix nom. */
  copiaText(cami: string, text: string): Promise<void>
  llegeixFoto(cami: string): Promise<Uint8Array<ArrayBuffer> | null>
  escriuFoto(cami: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>
  esborraFotos(camins: string[]): Promise<void>
}
