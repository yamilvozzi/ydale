import { alturaAbsoluta, claseDeNota, transponerAltura } from '../teoria/notas.js'
import { componerEscala } from '../teoria/escalas.js'
import { componerArpegio } from '../teoria/acordes.js'

export const trompeta = {
  id: 'trompetaBb', nombre: 'Trompeta en Si♭',
  capacidades: { representacion: 'pistones', polifonia: 1 },
  afinacionInicial: 'Bb', afinaciones: { Bb: ['Bb'] },
  registroEscrito: { minimo: 54, maximo: 84 },
}

export const escrita = altura => transponerAltura(altura, { pasos: 1, semitonos: 2 })
export const concierto = altura => transponerAltura(altura, { pasos: -1, semitonos: -2 })

// Yamaha, Trumpet fingering chart. Por semitón escrito desde Fa#3.
// Primera opción convencional, seguidas por las alternativas de la tabla.
const tabla = [
  '123', '13', '23', '12/3', '1', '2',
  '0', '123', '13', '23', '12/3', '1', '2', '0/13', '23', '12/3', '1', '2',
  '0/23', '12', '1/13', '2/23', '0/12/3', '1', '2', '0/13', '23', '12/3', '1', '2',
  '0',
]
// Alturas abiertas escritas por parcial. El séptimo queda fuera de la tabla convencional.
const parciales = new Map([[60, 2], [67, 3], [72, 4], [76, 5], [79, 6], [84, 8]])

export function digitaciones(alturaEscrita) {
  const entrada = tabla[alturaEscrita - trompeta.registroEscrito.minimo]
  if (!entrada) return []
  return entrada.split('/').map(codigo => {
    const pistones = ['1', '2', '3'].map(n => codigo.includes(n))
    const descenso = 2 * pistones[0] + pistones[1] + 3 * pistones[2]
    return { pistones, parcial: parciales.get(alturaEscrita + descenso) }
  })
}

function notaDigitada(real, alternativas) {
  const parte = escrita(real)
  const midi = alturaAbsoluta(parte)
  const opciones = digitaciones(midi)
  const alternativa = alternativas?.[midi] ?? 0
  return { real, parte, midi, opciones, ...(opciones[alternativa] ?? opciones[0]) }
}

function notasAcorde({ raiz, notas, bajo }, alternativas) {
  const base = [3, 4, 5].map(octava => ({ nota: raiz, octava }))
    .find(n => alturaAbsoluta(escrita(n)) >= 60 && alturaAbsoluta(escrita(n)) <= 71)
  const resultado = notas.map(({ grado, semitonos }) => {
    const real = transponerAltura(base, { pasos: (grado - 1) % 7, semitonos: semitonos % 12 })
    return { ...notaDigitada(real, alternativas), grado, semitonos, bajo: bajo && claseDeNota(real.nota) === claseDeNota(bajo) }
  })
  if (bajo && !resultado.some(n => n.bajo)) {
    const real = [3, 4, 5].map(octava => ({ nota: bajo, octava }))
      .find(n => alturaAbsoluta(escrita(n)) >= 60 && alturaAbsoluta(escrita(n)) <= 71)
    resultado.push({ ...notaDigitada(real, alternativas), bajo: true })
  }
  return resultado
}

// Una octava completa. En el extremo agudo se recorre hacia abajo desde la tónica.
function secuencia(datos, vista = {}) {
  const { tonica, tipo, calidad } = datos
  const formula = tipo ? componerEscala(tonica, tipo) : componerArpegio(tonica, calidad)
  const { minimo, maximo } = trompeta.registroEscrito
  const registros = [2, 3, 4, 5, 6].map(octava => {
    const real = { nota: tonica, octava }
    const parte = escrita(real)
    const midi = alturaAbsoluta(parte)
    return { real, parte, midi, descendente: midi + 12 > maximo }
  }).filter(r => r.midi >= minimo && r.midi <= maximo)
  const inicio = registros.find(r => r.midi === vista.inicio) ??
    registros.find(r => r.midi >= 60 && !r.descendente) ?? registros[0]
  const base = inicio.real.octava - Number(inicio.descendente)
  // Llevar las extensiones al mismo registro para leer toda la fórmula en una octava.
  const pasos = tipo ? formula : [...formula].sort((a, b) => a.semitonos % 12 - b.semitonos % 12)
  const recorrido = [...pasos, { semitonos: 12, grado: 8 }]
  const notas = recorrido.map(({ grado, semitonos }) => {
    const real = transponerAltura({ nota: tonica, octava: base }, { pasos: grado === 8 ? 7 : (grado - 1) % 7, semitonos: grado === 8 ? 12 : semitonos % 12 })
    return { grado, semitonos, ...notaDigitada(real, vista.alternativas) }
  })
  return { inicio, registros, notas: inicio.descendente ? notas.reverse() : notas }
}

export const pistones = { secuencia, notasAcorde }
