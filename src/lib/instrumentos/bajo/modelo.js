import { crearDiapason } from '../diapason.js'

const comunes = [
  { nota: 'G', octava: 2 }, { nota: 'D', octava: 2 },
  { nota: 'A', octava: 1 }, { nota: 'E', octava: 1 },
]

function modelo(id, nombre, abiertas) {
  const puntos = Object.fromEntries([3, 5, 7, 9, 15, 17, 19].map(t => [t, [1]]))
  puntos[12] = [0, abiertas.length - 2]
  const diapason = crearDiapason({
    abiertas, trastes: 15, completos: 20, puntos, filaDigitacion: i => abiertas.length - 1 - i,
  })
  return {
    id, nombre, diapason,
    capacidades: { representacion: 'diapason', polifonia: abiertas.length, patrones: 'posiciones', digitaciones: true },
    afinacionInicial: 'estandar',
    afinaciones: { estandar: [...diapason.afinacion].reverse() },
  }
}

export const bajo4 = modelo('bajo4', 'Bajo de 4 cuerdas', comunes)
export const bajo5 = modelo('bajo5', 'Bajo de 5 cuerdas', [...comunes, { nota: 'B', octava: 0 }])
