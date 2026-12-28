import type { DadesUsuari, Enviament, Usuari } from './protocol'
import type { Categoria, DadesCategoria, DadesRecepta, DadesUnitat, Recepta, Unitat } from './tipus'

/** Operació rebutjada per una regla de l'app. El missatge es pot ensenyar tal qual a l'usuari. */
export class ErrorDades extends Error {}

/** Imatges acabades d'afegir al formulari, per identificador. */
export type FotosNoves = ReadonlyMap<string, Blob>

/** Situació de la sessió i de la sincronització. L'objecte canvia cada vegada que canvia res. */
export interface Situacio {
  /** Qui ha entrat; `null` si no ha entrat ningú i `undefined` mentre es comprova. */
  jo: Usuari | null | undefined
  sincronitzant: boolean
  /** Per què ha fallat l'última sincronització, si ha fallat. */
  avis: string | null
  /** Data ISO de l'última sincronització correcta. */
  sincronitzatEl: string | null
  /** Data ISO de l'última còpia de seguretat. Només la sap l'administrador. */
  copiaEl: string | null
  /** Fotos que encara falta baixar per veure-ho tot sense internet. */
  fotosPendents: number
  /** Augmenta cada vegada que canvien les dades: les pantalles les han de tornar a llegir. */
  revisio: number
}

/**
 * Contracte de la capa de dades. Les pantalles només coneixen aquesta interfície, i no saben on es
 * guarden les dades. Les lectures surten de la còpia del dispositiu i funcionen sense internet. Els
 * canvis van al servidor, que comprova els permisos, i fallen amb `ErrorDades` si no hi ha connexió.
 */
export interface Repositori {
  situacio(): Situacio
  /** Avisa de cada canvi de `situacio`. Retorna la funció per deixar d'escoltar. */
  escolta(avisa: () => void): () => void
  /** Entra amb un codi d'accés i baixa les receptes. Falla amb `ErrorDades` si el codi no val. */
  entra(codi: string): Promise<void>
  /** Surt i esborra la còpia de les dades d'aquest dispositiu. */
  surt(): Promise<void>
  /** Baixa els canvis dels altres. No falla mai: si no pot, ho diu a `situacio().avis`. */
  sincronitza(): Promise<void>

  /** Totes les receptes, ordenades per títol. */
  llistaReceptes(): Promise<Recepta[]>
  obteRecepta(id: string): Promise<Recepta | undefined>
  /**
   * Desa la recepta i, alhora, les fotos noves que fa servir: o es desa tot o no es desa res. Falla
   * si la categoria, alguna unitat o alguna foto ja no existeix. Si es torna a provar després d'un
   * error, s'ha de fer amb el mateix `id`: així no es duplica.
   */
  creaRecepta(dades: DadesRecepta, fotosNoves?: FotosNoves, id?: string): Promise<Recepta>
  /**
   * Com `creaRecepta`. `versioBase` és la versió que s'ha obert per editar: si mentrestant algú altre
   * l'ha canviada, falla en lloc de trepitjar-li els canvis.
   */
  actualitzaRecepta(
    id: string,
    dades: DadesRecepta,
    fotosNoves?: FotosNoves,
    versioBase?: number,
  ): Promise<Recepta>
  /**
   * Desa moltes receptes en diversos enviaments. Si falla a mitges, les anteriors ja són desades.
   * `onProgres` rep quantes n'hi ha de fetes.
   */
  desaReceptes(
    enviaments: Enviament[],
    obteFoto: (id: string) => Promise<Blob | undefined>,
    onProgres?: (fetes: number) => void,
  ): Promise<void>
  /** Esborra la recepta i les seves fotos per a tothom. Només l'administrador. */
  esborraRecepta(id: string): Promise<void>
  /** Si la foto encara no és al dispositiu, la baixa. */
  obteFoto(id: string): Promise<Blob | undefined>

  /**
   * Identificadors dels passos marcats com a fets en aquest dispositiu. No es comparteixen, i
   * caduquen sols al cap d'un dia de l'última marca.
   */
  passosFets(receptaId: string): string[]
  desaPassosFets(receptaId: string, passos: string[]): void

  /*
   * Configuració. Les receptes guarden l'identificador de la categoria i de les unitats: canviar un
   * nom es veu a totes. Crear i actualitzar fallen amb `ErrorDades` si el nom és buit o repetit;
   * esborrar, si alguna recepta fa servir l'element. Només la pot canviar l'administrador.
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

  /* Usuaris. Tothom en pot llegir els noms; només l'administrador els pot canviar. */
  llistaUsuaris(): Promise<Usuari[]>
  /** Retorna el codi d'accés, que no es pot tornar a consultar. */
  creaUsuari(dades: DadesUsuari): Promise<string>
  actualitzaUsuari(id: string, dades: DadesUsuari): Promise<void>
  /** Crea un codi nou; l'anterior deixa de funcionar. Serveix també per tornar a donar accés. */
  renovaCodi(id: string): Promise<string>
  anullaCodi(id: string): Promise<void>

  /** Apunta que l'administrador acaba de baixar una còpia de seguretat. */
  anotaCopia(): Promise<void>
}
