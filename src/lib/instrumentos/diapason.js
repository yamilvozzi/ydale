import { alturaAbsoluta, NOTAS } from '../teoria/notas.js'

export const clavePosicion = (cuerda, traste) => `${cuerda}:${traste}`

export function notaEnTraste(notaAlAire, traste) {
  const indice = NOTAS.indexOf(notaAlAire)
  if (indice === -1) return null
  return NOTAS[(indice + traste) % NOTAS.length]
}

// Cuerdas en orden visual. La fila de digitación se define en cada instrumento.
export function crearDiapason({ abiertas, trastes, completos, puntos, filaDigitacion }) {
  const alturas = abiertas.map(alturaAbsoluta)
  const afinacion = alturas.map(altura => NOTAS[altura % NOTAS.length])
  const cuerdas = afinacion.map((nota, cuerda) => ({
    cuerda, nota, fila: filaDigitacion(cuerda), ultima: cuerda === afinacion.length - 1,
  }))
  return {
    cuerdas, afinacion, alturas, trastes, completos, puntos,
    referencias: Object.keys(puntos).map(Number),
    registro: { minimo: Math.min(...alturas), maximo: Math.max(...alturas) + completos },
    nota: (cuerda, traste) => notaEnTraste(afinacion[cuerda], traste),
    posicionesVacias: columnas => cuerdas.map(() => Array(columnas).fill('vacio')),
  }
}
