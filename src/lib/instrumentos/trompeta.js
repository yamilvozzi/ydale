import { crearViento } from './viento.js'
import { transponerAltura } from '../teoria/notas.js'

export const trompeta = {
  id: 'trompetaBb', nombre: 'Trompeta en Si♭',
  capacidades: { representacion: 'pistones', polifonia: 1 },
  afinacionInicial: 'Bb', afinaciones: { Bb: ['Bb'] },
  registroEscrito: { minimo: 54, maximo: 84 },
}

export const escrita = altura => transponerAltura(altura, { pasos: 1, semitonos: 2 })
export const concierto = altura => transponerAltura(altura, { pasos: -1, semitonos: -2 })

// Yamaha, Trumpet fingering chart. Por semitón escrito desde Fa#3.
// Primera opción convencional, seguidas por las alternativas de la tabla.
const tabla = [
  '123', '13', '23', '12/3', '1', '2',
  '0', '123', '13', '23', '12/3', '1', '2', '0/13', '23', '12/3', '1', '2',
  '0/23', '12', '1/13', '2/23', '0/12/3', '1', '2', '0/13', '23', '12/3', '1', '2',
  '0',
]
// Alturas abiertas escritas por parcial. El séptimo queda fuera de la tabla convencional.
const parciales = new Map([[60, 2], [67, 3], [72, 4], [76, 5], [79, 6], [84, 8]])

export function digitaciones(alturaEscrita) {
  const entrada = tabla[alturaEscrita - trompeta.registroEscrito.minimo]
  if (!entrada) return []
  return entrada.split('/').map(codigo => {
    const pistones = ['1', '2', '3'].map(n => codigo.includes(n))
    const descenso = 2 * pistones[0] + pistones[1] + 3 * pistones[2]
    return { pistones, parcial: parciales.get(alturaEscrita + descenso) }
  })
}

export const pistones = crearViento(trompeta, escrita, digitaciones)
