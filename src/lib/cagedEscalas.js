import { ubicarPatronesCaged } from './caged.js'
import { AFINACION, normalizarEscala, notaEnTraste, NOTAS, obtenerMarcadoresEscala } from './escalas.js'

// Plantillas en C, de la sexta a la primera cuerda. Los puntos que
// comparten dos dibujos se indican en ambos.
const PENTATONICA_MAYOR = {
  C: [[0, 3], [0, 3], [0, 2], [0, 2], [1, 3], [0, 3]],
  A: [[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]],
  G: [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]],
  E: [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]],
  D: [[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]],
}

const PENTATONICA_MENOR = {
  C: [[1, 3], [1, 3], [1, 3], [0, 3], [1, 4], [1, 3]],
  A: [[3, 6], [3, 6], [3, 5], [3, 5], [4, 6], [3, 6]],
  G: [[6, 8], [6, 8], [5, 8], [5, 8], [6, 8], [6, 8]],
  E: [[8, 11], [8, 10], [8, 10], [8, 10], [8, 11], [8, 11]],
  D: [[11, 13], [10, 13], [10, 13], [10, 12], [11, 13], [11, 13]],
}

const JONICO = {
  C: [[0, 1, 3], [0, 2, 3], [0, 2, 3], [0, 2], [0, 1, 3], [0, 1, 3]],
  A: [[3, 5], [2, 3, 5], [2, 3, 5], [2, 4, 5], [3, 5, 6], [3, 5]],
  G: [[5, 7, 8], [5, 7, 8], [5, 7], [4, 5, 7], [5, 6, 8], [5, 7, 8]],
  E: [[7, 8, 10], [7, 8, 10], [7, 9, 10], [7, 9, 10], [8, 10], [7, 8, 10]],
  D: [[10, 12, 13], [10, 12], [9, 10, 12], [9, 10, 12], [10, 12, 13], [10, 12, 13]],
}

const EOLICO = {
  C: [[1, 3, 4], [1, 3], [0, 1, 3], [0, 1, 3], [1, 3, 4], [1, 3, 4]],
  A: [[3, 4, 6], [3, 5, 6], [3, 5, 6], [3, 5], [3, 4, 6], [3, 4, 6]],
  G: [[6, 8], [5, 6, 8], [5, 6, 8], [5, 7, 8], [6, 8, 9], [6, 8]],
  E: [[8, 10, 11], [8, 10, 11], [8, 10], [7, 8, 10], [8, 9, 11], [8, 10, 11]],
  D: [[10, 11, 13], [10, 11, 13], [10, 12, 13], [10, 12, 13], [11, 13], [10, 11, 13]],
}

// La quinta disminuida prolonga o conecta digitaciones concretas de la pentatónica menor.
const QUINTA_BLUES = {
  C: [[2], [], [4], [], [], [2]],
  A: [[2], [], [4], [], [], [2]],
  G: [[], [], [4], [], [7], []],
  E: [[], [9], [], [11], [], []],
  D: [[], [9], [], [11], [], []],
}

const BLUES = Object.fromEntries(Object.entries(PENTATONICA_MENOR).map(([forma, filas]) => [
  forma, filas.map((trastes, fila) => [...trastes, ...QUINTA_BLUES[forma][fila]]),
]))

// Los modos conservan la asignación de los grados a las cuerdas del
// dibujo mayor o menor. Sólo se desplazan los grados que altera el modo.
function adaptarModo(plantillas, origen, destino) {
  const marcadores = obtenerMarcadoresEscala('C', origen)
  const semitonos = [...obtenerMarcadoresEscala('C', destino).keys()].map(nota => NOTAS.indexOf(nota))
  return Object.fromEntries(Object.entries(plantillas).map(([forma, filas]) => [
    forma, filas.map((trastes, fila) => {
      const cuerda = AFINACION.at(-1 - fila)
      return trastes.map(traste => {
        const nota = notaEnTraste(cuerda, traste)
        const { grado } = marcadores.get(nota)
        return traste + semitonos[grado - 1] - NOTAS.indexOf(nota)
      })
    }),
  ]))
}

const PLANTILLAS = {
  mayor: JONICO,
  menor: EOLICO,
  lidio: adaptarModo(JONICO, 'mayor', 'lidio'),
  mixolidio: adaptarModo(JONICO, 'mayor', 'mixolidio'),
  dorico: adaptarModo(EOLICO, 'menor', 'dorico'),
  frigio: adaptarModo(EOLICO, 'menor', 'frigio'),
  locrio: adaptarModo(EOLICO, 'menor', 'locrio'),
  pentatonica_mayor: PENTATONICA_MAYOR,
  pentatonica_menor: PENTATONICA_MENOR,
  blues: BLUES,
}

export function patronesCagedEscala(tonica, tipo, maxTraste) {
  const escala = normalizarEscala({ tonica, tipo })
  return ubicarPatronesCaged(escala.tonica, PLANTILLAS[escala.tipo], maxTraste)
}
