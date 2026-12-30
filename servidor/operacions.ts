import { randomUUID } from 'node:crypto'
import { ID_ADMINISTRADOR, type Enviament } from '../src/dades/protocol.js'
import type { DadesRecepta } from '../src/dades/tipus.js'
import {
  comprovaCategoria,
  comprovaUnitat,
  receptesAmbCategoria,
  receptesAmbUnitat,
  textEnUs,
  type Comprovacio,
} from '../src/domini/configuracio.js'
import { ErrorPeticio } from './errors.js'
import type { Estat, ReceptaDesada, UsuariDesat } from './estat.js'
import {
  identificador,
  llegeixDireccio,
  llegeixEnviaments,
  llegeixNoms,
  llegeixRecepta,
  llegeixUsuari,
} from './valida.js'

export interface Context {
  /** Còpia de l'estat amb la versió ja augmentada. L'operació la modifica. */
  estat: Estat
  usuari: UsuariDesat
  /** El que ha enviat l'app, sense comprovar. */
  cos: Record<string, unknown>
  /** Fotos que hi haurà disponibles: les que ja fa servir alguna recepta i les que s'acaben d'enviar. */
  fotos: ReadonlySet<string>
  /** Crea un codi d'accés i en retorna també l'empremta. */
  nouCodi: () => { codi: string; empremta: string }
}

export interface Operacio {
  /** Si no ho diu, la pot fer qualsevol usuari i és l'operació qui comprova els permisos. */
  nomesAdministrador?: boolean
  executa: (context: Context) => { codi?: string } | void
}

function exigeix<T>({ dades, error }: Comprovacio<T>): T {
  if (error !== undefined) throw new ErrorPeticio(409, error)
  return dades as T
}

const seguentOrdre = (elements: { ordre: number }[]) =>
  Math.max(0, ...elements.map((element) => element.ordre)) + 1

function troba<T extends { id: string }>(elements: T[], valor: unknown): T {
  const id = identificador(valor)
  const element = elements.find((e) => e.id === id)
  if (!element) throw new ErrorPeticio(409, "Aquest element ja no existeix: s'ha esborrat.")
  return element
}

const sense = <T extends { id: string }>(elements: T[], { id }: T) =>
  elements.filter((element) => element.id !== id)

function exigeixReferencies(estat: Estat, dades: DadesRecepta, fotos: ReadonlySet<string>) {
  if (!estat.categories.some((c) => c.id === dades.categoriaId))
    throw new ErrorPeticio(409, "La categoria triada s'ha esborrat. Tria'n una altra.")
  const perduda = dades.ingredients.find(
    (i) => i.unitatId !== null && !estat.unitats.some((u) => u.id === i.unitatId),
  )
  if (perduda)
    throw new ErrorPeticio(
      409,
      `La unitat de l'ingredient «${perduda.nom}» s'ha esborrat. Tria'n una altra.`,
    )
  const { foto } = dades
  if (foto && !(fotos.has(foto.id) && fotos.has(foto.miniaturaId)))
    throw new ErrorPeticio(409, "Falta la foto d'aquesta recepta. Treu-la o torna-la a afegir.")
}

function autorDe({ estat, usuari }: Context, enviament: Enviament): string {
  if (enviament.autorId === undefined || usuari.rol !== 'administrador') return usuari.id
  return estat.usuaris.some((u) => u.id === enviament.autorId)
    ? enviament.autorId
    : ID_ADMINISTRADOR
}

function desaRecepta(context: Context, enviament: Enviament) {
  const { estat, usuari, fotos } = context
  const { id, dades, versioBase } = enviament
  const anterior = estat.receptes.find((recepta) => recepta.id === id)

  if (anterior && usuari.rol === 'autor' && anterior.autorId !== usuari.id)
    throw new ErrorPeticio(403, 'Només pots corregir les receptes que has creat tu.')
  // Si la connexió es talla després de desar, l'app ho torna a enviar: no és cap conflicte.
  if (anterior && JSON.stringify(llegeixRecepta(anterior)) === JSON.stringify(dades)) return
  if (!anterior && versioBase !== null)
    throw new ErrorPeticio(409, "No s'ha desat: mentrestant, algú ha esborrat aquesta recepta.")
  if (anterior && anterior.versio !== versioBase)
    throw new ErrorPeticio(
      409,
      "No s'ha desat: mentrestant, algú altre ha canviat aquesta recepta. Copia el que vulguis conservar, surt sense desar i torna-la a obrir per veure'n la versió nova.",
    )

  // Una app oberta amb la versió d'abans no coneix el tipus o l'Airfryer: en desar, ho esborraria sense avisar.
  const senseTipus = anterior?.tipologia && !dades.tipologia
  const senseAirfryer =
    anterior?.passos.some((pas) => pas.airfryer) && !(Number(context.cos.format) >= 2)
  if (senseTipus || senseAirfryer)
    throw new ErrorPeticio(
      409,
      "No s'ha desat: tens oberta una versió antiga de l'app. Copia el que vulguis conservar, tanca l'app del tot i torna-la a obrir.",
    )

  exigeixReferencies(estat, dades, fotos)
  const ara = new Date().toISOString()
  const recepta: ReceptaDesada = {
    ...dades,
    id,
    autorId: anterior?.autorId ?? autorDe(context, enviament),
    creadaEl: anterior?.creadaEl ?? enviament.creadaEl ?? ara,
    modificadaEl: ara,
    versio: estat.versio,
  }
  estat.receptes = [...estat.receptes.filter((r) => r.id !== id), recepta]
  estat.esborrades = estat.esborrades.filter((esborrada) => esborrada.id !== id)
}

/** L'usuari que es vol canviar. L'administrador no pot perdre l'accés ni el seu tipus. */
function trobaUsuari({ estat, cos }: Context): UsuariDesat {
  const usuari = troba(estat.usuaris, cos.id)
  if (usuari.id === ID_ADMINISTRADOR)
    throw new ErrorPeticio(409, "El codi de l'administrador només es pot canviar a Vercel.")
  return usuari
}

function exigeixNomLliure(estat: Estat, nom: string, id?: string) {
  const clau = nom.toLocaleLowerCase('ca')
  if (estat.usuaris.some((u) => u.id !== id && u.nom.toLocaleLowerCase('ca') === clau))
    throw new ErrorPeticio(409, `Ja hi ha un usuari que es diu «${nom}».`)
}

export const OPERACIONS: Record<string, Operacio> = {
  desaReceptes: {
    executa(context) {
      llegeixEnviaments(context.cos.receptes).forEach((enviament) =>
        desaRecepta(context, enviament),
      )
    },
  },

  esborraRecepta: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const id = identificador(cos.id)
      if (!estat.receptes.some((recepta) => recepta.id === id)) return
      estat.receptes = estat.receptes.filter((recepta) => recepta.id !== id)
      estat.esborrades.push({ id, versio: estat.versio })
    },
  },

  creaCategoria: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const { nom } = exigeix(comprovaCategoria(llegeixNoms(cos.dades), estat.categories))
      estat.categories.push({ nom, id: randomUUID(), ordre: seguentOrdre(estat.categories) })
    },
  },

  actualitzaCategoria: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const categoria = troba(estat.categories, cos.id)
      const altres = sense(estat.categories, categoria)
      categoria.nom = exigeix(comprovaCategoria(llegeixNoms(cos.dades), altres)).nom
    },
  },

  mouCategoria: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const direccio = llegeixDireccio(cos.direccio)
      const ordenades = estat.categories.sort((a, b) => a.ordre - b.ordre)
      const index = ordenades.indexOf(troba(ordenades, cos.id))
      const veina = ordenades[index + direccio]
      if (!veina) return
      ordenades[index + direccio] = ordenades[index]
      ordenades[index] = veina
      ordenades.forEach((categoria, posicio) => (categoria.ordre = posicio + 1))
    },
  },

  esborraCategoria: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const categoria = troba(estat.categories, cos.id)
      const enUs = receptesAmbCategoria(estat.receptes, categoria.id)
      if (enUs > 0) throw new ErrorPeticio(409, textEnUs(enUs))
      if (estat.categories.length === 1)
        throw new ErrorPeticio(409, "No es pot esborrar: hi ha d'haver almenys una categoria.")
      estat.categories = sense(estat.categories, categoria)
    },
  },

  creaUnitat: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const dades = exigeix(comprovaUnitat(llegeixNoms(cos.dades), estat.unitats))
      estat.unitats.push({ ...dades, id: randomUUID(), ordre: seguentOrdre(estat.unitats) })
    },
  },

  actualitzaUnitat: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const unitat = troba(estat.unitats, cos.id)
      const altres = sense(estat.unitats, unitat)
      const { nom, plural } = exigeix(comprovaUnitat(llegeixNoms(cos.dades), altres))
      unitat.nom = nom
      if (plural) unitat.plural = plural
      else delete unitat.plural
    },
  },

  esborraUnitat: {
    nomesAdministrador: true,
    executa({ estat, cos }) {
      const unitat = troba(estat.unitats, cos.id)
      const enUs = receptesAmbUnitat(estat.receptes, unitat.id)
      if (enUs > 0) throw new ErrorPeticio(409, textEnUs(enUs))
      estat.unitats = sense(estat.unitats, unitat)
    },
  },

  creaUsuari: {
    nomesAdministrador: true,
    executa({ estat, cos, nouCodi }) {
      const dades = llegeixUsuari(cos.dades)
      exigeixRolFamiliar(dades.rol)
      exigeixNomLliure(estat, dades.nom)
      const { codi, empremta } = nouCodi()
      estat.usuaris.push({ ...dades, id: randomUUID(), actiu: true, empremta })
      return { codi }
    },
  },

  actualitzaUsuari: {
    nomesAdministrador: true,
    executa(context) {
      const dades = llegeixUsuari(context.cos.dades)
      // El nom de l'administrador sí que es pot canviar: surt a les receptes que crea.
      const esAdministrador = context.cos.id === ID_ADMINISTRADOR
      const usuari = esAdministrador
        ? troba(context.estat.usuaris, ID_ADMINISTRADOR)
        : trobaUsuari(context)
      exigeixNomLliure(context.estat, dades.nom, usuari.id)
      usuari.nom = dades.nom
      if (esAdministrador) return
      exigeixRolFamiliar(dades.rol)
      usuari.rol = dades.rol
    },
  },

  /** Substitueix el codi anterior, que deixa de funcionar. També torna a donar accés. */
  renovaCodi: {
    nomesAdministrador: true,
    executa(context) {
      const usuari = trobaUsuari(context)
      const { codi, empremta } = context.nouCodi()
      usuari.empremta = empremta
      usuari.actiu = true
      return { codi }
    },
  },

  anullaCodi: {
    nomesAdministrador: true,
    executa(context) {
      const usuari = trobaUsuari(context)
      usuari.actiu = false
      delete usuari.empremta
    },
  },

  anotaCopia: {
    nomesAdministrador: true,
    executa({ estat }) {
      estat.copiaEl = new Date().toISOString()
    },
  },
}

function exigeixRolFamiliar(rol: string) {
  if (rol === 'administrador')
    throw new ErrorPeticio(
      409,
      "Només hi pot haver un administrador. Tria un altre tipus d'usuari.",
    )
}
