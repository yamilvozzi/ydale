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

// Cambios de cuerda a la misma altura, en Do. Cada par es [cuerda, traste],
// con la numeración física de 6.ª a 1.ª. Se conserva el recorrido y las tónicas.
const CAMBIOS_DE_CUERDA = {
  m: { D: [[3, 8], [4, 13]] },
  dim: { D: [[3, 8], [4, 13]] },
  maj7: {
    // La séptima grave queda junto a la tónica de la quinta cuerda.
    A: [[6, 7], [5, 2]],
    G: [[4, 9], [3, 4]],
    E: [[2, 12], [1, 7]],
    D: [[5, 14], [4, 9]],
  },
  m7: { A: [[4, 1], [5, 6]], E: [[5, 6], [6, 11]], D: [[3, 8], [4, 13]] },
  m7b5: { A: [[4, 1], [5, 6]], E: [[5, 6], [6, 11]], D: [[3, 8], [4, 13]] },
  dim7: { D: [[3, 8], [4, 13]] },
}

// Se parte de las voces de cada forma y se ajustan a la calidad elegida.
function plantillaArpegio(calidad) {
  const porGrado = new Map(FORMULAS_ACORDES[calidad].grados.map(([distancia, grado]) => [grado, distancia]))
  const dominante = new Map(FORMULAS_ACORDES['7'].grados)
  return Object.fromEntries(Object.entries(DOMINANTE).map(([forma, filas]) => {
    const digitacion = filas.map((trastes, fila) => trastes.flatMap(traste => {
      const nota = notaEnTraste(AFINACION.at(-1 - fila), traste)
      const distancia = NOTAS.indexOf(nota)
      const nuevaDistancia = porGrado.get(dominante.get(distancia))
      return nuevaDistancia === undefined ? [] : [traste + nuevaDistancia - distancia]
    }))
    const cambio = CAMBIOS_DE_CUERDA[calidad]?.[forma]
    if (cambio) {
      const [[cuerdaOrigen, trasteOrigen], [cuerdaDestino, trasteDestino]] = cambio
      digitacion[6 - cuerdaOrigen] = digitacion[6 - cuerdaOrigen].filter(traste => traste !== trasteOrigen)
      digitacion[6 - cuerdaDestino].push(trasteDestino)
      digitacion[6 - cuerdaDestino].sort((a, b) => a - b)
    }
    return [forma, digitacion]
  }))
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
