import { alteracion, notaDeGrado } from './notas.js'

export const INTERVALOS_ESCALA = {
  mayor: [2, 2, 1, 2, 2, 2, 1],
  menor: [2, 1, 2, 2, 1, 2, 2],
  dorico: [2, 1, 2, 2, 2, 1, 2],
  frigio: [1, 2, 2, 2, 1, 2, 2],
  lidio: [2, 2, 2, 1, 2, 2, 1],
  mixolidio: [2, 2, 1, 2, 2, 1, 2],
  locrio: [1, 2, 2, 1, 2, 2, 2],
  blues: [3, 2, 1, 1, 3, 2],
  pentatonica_mayor: [2, 2, 3, 2, 3],
  pentatonica_menor: [3, 2, 2, 3, 2],
}

// Grados desde cero. En blues, la quinta disminuida y la justa comparten letra.
const GRADOS_ESCALA = {
  pentatonica_mayor: [0, 1, 2, 4, 5],
  pentatonica_menor: [0, 2, 3, 4, 6],
  blues: [0, 2, 3, 4, 4, 6],
}

export function componerEscala(tonica, tipo) {
  const grados = GRADOS_ESCALA[tipo]
  let distancia = 0
  return INTERVALOS_ESCALA[tipo].map((paso, indice) => {
    const grado = (grados?.[indice] ?? indice) + 1
    const nota = notaDeGrado(tonica, grado, distancia)
    distancia += paso
    return nota
  })
}

const ARMADURAS_MAYORES = { C: 0, D: 2, E: 4, F: -1, G: 1, A: 3, B: 5 }
const CALIDADES = {
  mayor: ['mayor', 'menor', 'menor', 'mayor', 'mayor', 'menor', 'disminuido'],
  menor: ['menor', 'disminuido', 'mayor', 'menor', 'menor', 'mayor', 'mayor'],
}

export function armonizarTonalidad(tonica, modo) {
  const armadura = ARMADURAS_MAYORES[tonica[0]] + 7 * alteracion(tonica) - (modo === 'menor' ? 3 : 0)
  const acordes = componerEscala(tonica, modo).map(({ nombre, clase }, i) => ({
    tonica: nombre, clase, modo: CALIDADES[modo][i],
  }))
  return { armadura, acordes, relativa: acordes[modo === 'mayor' ? 5 : 2] }
}
