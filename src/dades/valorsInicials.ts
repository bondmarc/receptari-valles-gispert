import type { Categoria, Unitat } from './tipus.js'

/*
 * Llistes amb què s'omple la base de dades el primer cop que s'obre l'app. A partir d'aquí manen
 * les dades desades: canviar aquest fitxer no modifica els dispositius que ja tenen l'app.
 */

export const CATEGORIES_INICIALS: Categoria[] = [
  { id: 'carn', nom: 'Carn', ordre: 1 },
  { id: 'peix', nom: 'Peix', ordre: 2 },
  { id: 'sopa', nom: 'Sopa', ordre: 3 },
  { id: 'amanida', nom: 'Amanida', ordre: 4 },
  { id: 'pasta-arros', nom: 'Pasta/Arròs', ordre: 5 },
  { id: 'verdura', nom: 'Verdura', ordre: 6 },
  { id: 'postres', nom: 'Postres', ordre: 7 },
  { id: 'altres', nom: 'Altres', ordre: 8 },
]

export const UNITATS_INICIALS: Unitat[] = [
  { id: 'g', nom: 'g', ordre: 1, conversio: { familia: 'massa', factor: 1 } },
  { id: 'kg', nom: 'kg', ordre: 2, conversio: { familia: 'massa', factor: 1000 } },
  { id: 'ml', nom: 'ml', ordre: 3, conversio: { familia: 'volum', factor: 1 } },
  { id: 'l', nom: 'L', ordre: 4, conversio: { familia: 'volum', factor: 1000 } },
  { id: 'unitat', nom: 'unitat', plural: 'unitats', ordre: 5 },
  { id: 'cullerada', nom: 'cullerada', plural: 'cullerades', ordre: 6 },
  { id: 'culleradeta', nom: 'culleradeta', plural: 'culleradetes', ordre: 7 },
  { id: 'pessic', nom: 'pessic', plural: 'pessics', ordre: 8 },
]
