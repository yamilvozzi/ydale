import { claseDeNota, NOTAS } from '../../teoria/notas.js'
import { clavePosicion } from '../diapason.js'
import { diapason, invertirFila } from './modelo.js'

const CANTIDAD_TRASTES = diapason.trastes
export const FORMAS_CAGED = ['C', 'A', 'G', 'E', 'D'].map((forma, indice) => ({
  numero: indice + 1,
  forma,
}))

export { clavePosicion }

/** Las plantillas representan una tonalidad de C, con filas de sexta a primera cuerda. */
export function ubicarPatronesCaged(tonica, plantillas, maxTraste = CANTIDAD_TRASTES) {
  const traslado = claseDeNota(tonica)
  const octava = NOTAS.length

  return new Map(FORMAS_CAGED.map(({ numero, forma }) => {
    const posiciones = new Set()
    for (const [fila, trastes] of plantillas[forma].entries()) {
      const cuerda = invertirFila(fila)
      for (const traste of trastes) {
        // Reducir cada punto por separado conserva los bordes de patrones
        // que cruzan la cejuela o el último traste visible.
        const primerTraste = ((traste + traslado) % octava + octava) % octava
        for (let actual = primerTraste; actual <= maxTraste; actual += octava) {
          posiciones.add(clavePosicion(cuerda, actual))
        }
      }
    }
    return [numero, posiciones]
  }))
}

export function unionPatronesCaged(patrones, numeros) {
  if (numeros.length === 0 || numeros.length === FORMAS_CAGED.length) return null
  return new Set(numeros.flatMap(numero => [...patrones.get(numero)]))
}

export function ventanasPatronesCaged(tonica, plantillas, numeros, maxTraste = CANTIDAD_TRASTES) {
  if (numeros.length === 0 || numeros.length === FORMAS_CAGED.length) return null
  const traslado = claseDeNota(tonica)
  const octava = NOTAS.length
  const ventanas = []
  for (const numero of numeros) {
    const forma = FORMAS_CAGED[numero - 1].forma
    const trastes = plantillas[forma].flat()
    const inicio = Math.min(...trastes) + traslado
    const fin = Math.max(...trastes) + traslado
    // Cada repetición se recorta como una ventana propia, incluso si cruza la cejuela.
    for (let vuelta = Math.ceil(-fin / octava); vuelta <= Math.floor((maxTraste - inicio) / octava); vuelta++) {
      ventanas.push({
        desde: Math.max(0, inicio + vuelta * octava),
        hasta: Math.min(maxTraste, fin + vuelta * octava),
      })
    }
  }
  return ventanas
}
