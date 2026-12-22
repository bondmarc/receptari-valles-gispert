import type { Rol, Usuari } from '../dades/protocol'
import type { Recepta } from '../dades/tipus'

/*
 * Serveix només per no ensenyar botons que no es poden fer servir. Qui fa complir els permisos és el
 * servidor (`servidor/operacions.ts`).
 */

type Jo = Usuari | null | undefined

export const potEditar = (jo: Jo, recepta: Recepta) =>
  jo?.rol === 'administrador' ||
  jo?.rol === 'editor' ||
  (jo?.rol === 'autor' && recepta.autorId === jo.id)

export const potEsborrar = (jo: Jo) => jo?.rol === 'administrador'

export const NOMS_ROL: Record<Rol, string> = {
  administrador: 'Administrador',
  editor: 'Editor',
  autor: 'Autor',
}

export const QUE_POT_FER: Record<Rol, string> = {
  administrador: "Ho pot fer tot i és l'únic que pot esborrar.",
  editor: 'Crea receptes i corregeix les de tothom.',
  autor: 'Crea receptes i només corregeix les seves.',
}
