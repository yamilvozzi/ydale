import { transponerAltura } from '../teoria/notas.js'
import { crearViento } from './viento.js'

export const saxoTenor = {
  id: 'saxoTenorBb', nombre: 'Saxofón tenor en Si♭',
  capacidades: { representacion: 'llaves', polifonia: 1 },
  afinacionInicial: 'Bb', afinaciones: { Bb: ['Bb'] },
  registroEscrito: { minimo: 58, maximo: 89 },
}

export const escrita = altura => transponerAltura(altura, { pasos: 8, semitonos: 14 })
export const concierto = altura => transponerAltura(altura, { pasos: -8, semitonos: -14 })

// Yamaha y Woodwind Fingering Guide, registro ordinario. Sólo contactos físicos.
// 123 izquierda, 456 derecha. Desde Re5 se repite el bloque con el pulgar.
const centrales = [
  '123456', '123456e', '12345', '1234', '1235/1234x', '123',
  '123g', '12', '1b/12s/14', '1', '2/1c', '',
]
const tabla = [
  '123456Ca', '123456CB', '123456C', '123456L',
  ...centrales, ...centrales,
  'D', 'DE', 'DEh', 'DEFh/f2',
]

export function digitaciones(midi) {
  const entrada = tabla[midi - saxoTenor.registroEscrito.minimo]
  if (entrada === undefined) return []
  return entrada.split('/').map(codigo => ({ llaves: (midi >= 74 ? 'O' : '') + codigo }))
}

export const llaves = crearViento(saxoTenor, escrita, digitaciones)
