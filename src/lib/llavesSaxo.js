import { tr } from '../i18n/index.js'
import { cifrado } from './notacion.js'

// Esquema frontal de contactos, de arriba abajo. Las dos hileras centrales
// corresponden a índice, medio y anular. No se dibujan las cazoletas acopladas.
const teclas = [
  ['O', 12,13, 5,10, 18, 'Octava'],
  ['f', 49,10, 9,4, -18, 'Frontal','F'],
  ['D', 26,32, 5,9, 30, 'Palma','D'],
  ['E', 11,47, 5,9, 30, 'Palma','Eb'],
  ['F', 25,62, 5,9, 30, 'Palma','F'],
  ['1', 48,31, 10,10, 0, 'Izquierda','1'],
  ['b', 65,44, 6,5, -30, 'Bis','Bb'],
  ['2', 48,56, 10,10, 0, 'Izquierda','2'],
  ['3', 48,81, 10,10, 0, 'Izquierda','3'],
  ['g', 19,91, 15,5, 0, 'Meñique','G#'],
  ['L', 10,106, 6,7, 0, 'Meñique','C#'],
  ['B', 27,106, 7,6, 0, 'Meñique','B'],
  ['a', 19,121, 15,5, 0, 'Meñique','Bb'],
  ['h', 80,86, 11,5, -15, 'Lateral','E'],
  ['c', 80,102, 11,5, -15, 'Lateral','C'],
  ['s', 80,118, 11,5, -15, 'Lateral','Bb'],
  ['4', 48,125, 10,10, 0, 'Derecha','1'],
  ['5', 48,150, 10,10, 0, 'Derecha','2'],
  ['6', 48,175, 10,10, 0, 'Derecha','3'],
  ['x', 76,162, 6,11, 24, 'Lateral','F#'],
  ['e', 73,190, 13,6, -18, 'Meñique','Eb'],
  ['C', 66,208, 14,6, -18, 'Meñique','C'],
]

export const marcoSaxo = '0 0 96 220'
export function diagramaLlaves(llaves) {
  return teclas.map(([id, cx, cy, rx, ry, giro, grupo, tecla]) => ({
    id, cx, cy, rx, ry, transform: 'rotate(' + giro + ' ' + cx + ' ' + cy + ')',
    activa: llaves.includes(id),
    etiqueta: tr(grupo) + (tecla ? ' ' + (/^[123]$/.test(tecla) ? tecla : cifrado(tecla)) : ''),
  }))
}
