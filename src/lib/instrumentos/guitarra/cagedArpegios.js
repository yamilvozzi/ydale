import { FORMAS_CAGED, ubicarPatronesCaged, ventanasPatronesCaged } from './caged.js'
import { normalizarArpegio } from '../../arpegios.js'

// Digitaciones auditadas en Do, de 6.ª a 1.ª cuerda. Cada forma describe
// una sola aparición. Los trastes negativos se resuelven al repetir por octava.
const PLANTILLAS = {
  '': {
    C: [[0, 3], [3], [2], [0], [1], [0, 3]],
    A: [[3], [3], [2, 5], [5], [5], [3]],
    G: [[8], [7], [5], [5], [5, 8], [8]],
    E: [[8], [7, 10], [10], [9], [8], [8]],
    D: [[12], [10], [10], [9, 12], [13], [12]],
  },
  m: {
    C: [[-1, 3], [3], [1], [0], [1], [-1, 3]],
    A: [[3], [3, 6], [5], [5], [4], [3]],
    G: [[8], [6], [5], [5, 8], [8], [8]],
    E: [[8, 11], [10], [10], [8], [8], [8]],
    D: [[11], [10], [10, 13], [12], [13], [11]],
  },
  dim: {
    C: [[-1, 2], [3], [1], [-1], [1], [-1, 2]],
    A: [[2], [3], [1, 4], [5], [4], [2]],
    G: [[8], [6], [4], [5, 8], [7], [8]],
    E: [[8], [6, 9], [10], [8], [7], [8]],
    D: [[11], [9], [10, 13], [11], [13], [11]],
  },
  aug: {
    C: [[0, 4], [3], [2], [1], [1], [0, 4]],
    A: [[4], [3], [2, 6], [5], [5], [4]],
    G: [[8], [7], [6], [5], [5, 9], [8]],
    E: [[8], [7, 11], [10], [9], [9], [8]],
    D: [[12], [11], [10], [9, 13], [13], [12]],
  },
  '7': {
    C: [[0, 3], [1, 3], [2], [0, 3], [1], [0, 3]],
    A: [[3, 6], [3], [2, 5], [3, 5], [5], [3, 6]],
    G: [[6, 8], [7], [5, 8], [5], [5, 8], [6, 8]],
    E: [[8], [7, 10], [8, 10], [9], [8, 11], [8]],
    D: [[12], [10, 13], [10, 14], [12], [11, 13], [12]],
  },
  maj7: {
    C: [[0, 3], [2, 3], [2], [0], [0, 1], [0, 3]],
    A: [[3], [2, 3], [2, 5], [4, 5], [5], [3]],
    G: [[7, 8], [7], [5, 9], [5], [5, 8], [7, 8]],
    E: [[8], [7, 10], [9, 10], [9], [8], [7, 8]],
    D: [[12], [10], [9, 10], [9, 12], [12, 13], [12]],
  },
  m7: {
    C: [[-1, 3], [1, 3], [1], [0, 3], [1], [-1, 3]],
    A: [[3, 6], [3, 6], [5], [3, 5], [4], [3, 6]],
    G: [[6, 8], [6], [5, 8], [5, 8], [8], [6, 8]],
    E: [[8, 11], [10], [8, 10], [8], [8, 11], [8]],
    D: [[11], [10, 13], [10, 13], [12], [11, 13], [11]],
  },
  m7b5: {
    C: [[-1, 2], [1, 3], [1], [-1, 3], [1], [-1, 2]],
    A: [[2, 6], [3, 6], [4], [3, 5], [4], [2, 6]],
    G: [[6, 8], [6], [4, 8], [5, 8], [7], [6, 8]],
    E: [[8, 11], [9], [8, 10], [8, 11], [11], [8]],
    D: [[11], [9, 13], [10, 13], [11], [11, 13], [11]],
  },
  dim7: {
    C: [[-1, 2], [0, 3], [1], [-1, 2], [1], [-1, 2]],
    A: [[2, 5], [3], [1, 4], [2, 5], [4], [2, 5]],
    G: [[5, 8], [6], [4, 7], [5, 8], [7], [5, 8]],
    E: [[8, 11], [9, 12], [10], [8, 11], [10], [8]],
    D: [[11], [9, 12], [10, 13], [11], [10, 13], [11]],
  },
}

export const claveDigitacion = (calidad, patron) => `${calidad}:${patron}`

export function digitacionOriginal(calidad, patron) {
  const forma = FORMAS_CAGED.find(item => item.numero === patron)?.forma
  return Object.hasOwn(PLANTILLAS, calidad) ? PLANTILLAS[calidad][forma]?.map(fila => [...fila]) : undefined
}

function plantillasActivas(calidad, preferencias) {
  const originales = PLANTILLAS[calidad]
  if (!preferencias?.size) return originales
  return Object.fromEntries(FORMAS_CAGED.map(({ numero, forma }) => [
    forma, preferencias.get(claveDigitacion(calidad, numero))?.digitacion ?? originales[forma],
  ]))
}

export function patronesCagedArpegio(arpegio, maxTraste, preferencias) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  return ubicarPatronesCaged(tonica, plantillasActivas(calidad, preferencias), maxTraste)
}

export function ventanasCagedArpegio(arpegio, numeros, maxTraste, preferencias) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  return ventanasPatronesCaged(tonica, plantillasActivas(calidad, preferencias), numeros, maxTraste)
}
