import { ubicarPatronesCaged, ventanasPatronesCaged } from './caged.js'
import { normalizarArpegio, SEPTIMAS_ARPEGIO, TRIADAS_ARPEGIO } from './arpegios.js'
import { AFINACION, NOTAS, notaEnTraste } from './escalas.js'
import { FORMULAS_ACORDES } from './formulasAcordes.js'

// Dominante en Do, de 6ª a 1ª. Cada cuerda aporta voces concretas
// alrededor de la forma, incluidas las que quedan antes de la tónica.
const DOMINANTE = {
  C: [[0, 3], [1, 3], [2], [0, 3], [1], [0, 3]],
  A: [[3, 6], [3], [2, 5], [3, 5], [5], [3, 6]],
  G: [[6, 8], [7], [5, 8], [5], [5, 8], [6, 8]],
  E: [[8], [7, 10], [8, 10], [9], [8, 11], [8]],
  D: [[12], [10, 13], [10], [9, 12], [11, 13], [12]],
}

// Cada voz conserva su cuerda y su grado. El intervalo se desplaza
// según la fórmula elegida y la séptima se omite únicamente en tríadas.
function plantillaArpegio(calidad) {
  const porGrado = new Map(FORMULAS_ACORDES[calidad].grados.map(([distancia, grado]) => [grado, distancia]))
  const dominante = new Map(FORMULAS_ACORDES['7'].grados)
  return Object.fromEntries(Object.entries(DOMINANTE).map(([forma, filas]) => [
    forma, filas.map((trastes, fila) => trastes.flatMap(traste => {
      const nota = notaEnTraste(AFINACION.at(-1 - fila), traste)
      const distancia = NOTAS.indexOf(nota)
      const nuevaDistancia = porGrado.get(dominante.get(distancia))
      return nuevaDistancia === undefined ? [] : [traste + nuevaDistancia - distancia]
    })),
  ]))
}

const plantillas = new Map([...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO].map(({ calidad }) => [calidad, plantillaArpegio(calidad)]))

export function patronesCagedArpegio(arpegio, maxTraste) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  return ubicarPatronesCaged(tonica, plantillas.get(calidad), maxTraste)
}

export function ventanasCagedArpegio(arpegio, numeros, maxTraste) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  return ventanasPatronesCaged(tonica, plantillas.get(calidad), numeros, maxTraste)
}
