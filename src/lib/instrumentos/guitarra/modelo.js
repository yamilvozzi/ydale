import { crearDiapason } from '../diapason.js'

// Alturas reales de primera a última cuerda. Las plantillas y SQL usan el orden inverso.
const abiertas = [
  { nota: 'E', octava: 4 }, { nota: 'B', octava: 3 }, { nota: 'G', octava: 3 },
  { nota: 'D', octava: 3 }, { nota: 'A', octava: 2 }, { nota: 'E', octava: 2 },
]
export const invertirFila = indice => abiertas.length - 1 - indice
export const diapason = crearDiapason({
  abiertas, trastes: 15, completos: 22, filaDigitacion: invertirFila,
  // Índice de la cuerda superior de cada espacio con incrustación.
  puntos: { 3: [2], 5: [2], 7: [2], 9: [2], 12: [1, 3], 15: [2], 17: [2], 19: [2], 21: [2] },
})

export const guitarra = {
  id: 'guitarra', nombre: 'Guitarra',
  diapason,
  capacidades: { representacion: 'diapason', polifonia: abiertas.length, patrones: 'CAGED', digitaciones: true },
  afinacionInicial: 'estandar',
  afinaciones: { estandar: [...diapason.afinacion].reverse() },
}
