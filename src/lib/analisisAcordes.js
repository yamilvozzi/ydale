import { entradaMusical } from './notacion.js'
import { componerAcorde } from './teoria/acordes.js'
import { claseDeNota } from './teoria/notas.js'
import { FORMULAS_ACORDES } from './teoria/formulas.js'

export function analizarCifrado(texto) {
  if (typeof texto !== 'string') return null
  const partes = entradaMusical(texto.trim()).replaceAll('♯', '#').replaceAll('♭', 'b')
    .match(/^([A-Ga-g][#b]?)([^/]*)(?:\/([A-Ga-g][#b]?))?$/)
  if (!partes) return null
  const normalizar = nota => nota[0].toUpperCase() + nota.slice(1)
  return componerAcorde(normalizar(partes[1]), partes[2], partes[3] ? normalizar(partes[3]) : null)
}

export const nombreCifrado = ({ raiz, calidad, bajo }) => raiz + calidad + (bajo ? '/' + bajo : '')

const prioridadPorIntervalo = { 0: 80, 7: 10, 17: 20 }

// Contrato histórico del generador. Sus grados empiezan en cero.
export function interpretarAcorde(texto) {
  const acorde = analizarCifrado(texto)
  if (!acorde) return null
  const { calidad } = acorde
  const formula = FORMULAS_ACORDES[calidad]
  const describir = nombre => ({ nombre, clase: claseDeNota(nombre) })
  const notas = acorde.notas.map(({ clase, nombre, grado, semitonos: intervalo }) => {
    const esencial = formula.esenciales.includes(intervalo)
    const prioridad = esencial ? 100 : (formula.prioridades[intervalo] ?? prioridadPorIntervalo[intervalo] ?? 40)
    return { clase, nombre, intervalo, grado: grado - 1, esencial, prioridad }
  })
  return {
    nombre: nombreCifrado(acorde), raiz: describir(acorde.raiz), calidad,
    bajo: acorde.bajo && describir(acorde.bajo), notas,
    voces: notas.filter(nota => nota.esencial || (formula.esenciales.length < 3 && nota.intervalo === 0)),
  }
}
