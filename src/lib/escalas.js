import { cifrado } from './notacion.js'
import { tr } from '../i18n/index.js'
import { NOTAS, alteracionIntervalo } from './teoria/notas.js'
import { INTERVALOS_ESCALA, componerEscala } from './teoria/escalas.js'
export { NOTAS, INTERVALOS_ESCALA }

// El orden coincide con la orientación visual pedida: 1.ª a 6.ª cuerda.
export const AFINACION = ['E', 'B', 'G', 'D', 'A', 'E']
export const CANTIDAD_TRASTES = 15
export const TRASTES_DIAPASON_COMPLETO = 22
// Cada valor indica la cuerda superior del espacio que ocupa el punto, desde cero.
export const PUNTOS_DE_TRASTE = {
  3: [2], 5: [2], 7: [2], 9: [2], 12: [1, 3], 15: [2], 17: [2], 19: [2], 21: [2],
}
export const TRASTES_DE_REFERENCIA = Object.keys(PUNTOS_DE_TRASTE).map(Number)

export const TIPOS_ESCALA = [
  { valor: 'mayor', etiqueta: 'Jónico (Mayor)' },
  { valor: 'lidio', etiqueta: 'Lidio' },
  { valor: 'mixolidio', etiqueta: 'Mixolidio' },
  { valor: 'pentatonica_mayor', etiqueta: 'Pent. Mayor' },
  { valor: 'locrio', etiqueta: 'Locrio' },
  { valor: 'menor', etiqueta: 'Eólico (Menor)' },
  { valor: 'dorico', etiqueta: 'Dórico' },
  { valor: 'frigio', etiqueta: 'Frigio' },
  { valor: 'pentatonica_menor', etiqueta: 'Pent. Menor' },
  { valor: 'blues', etiqueta: 'Blues' },
]

export function crearEscala() {
  return { tonica: 'C', tipo: 'mayor' }
}

export const normalizarTonica = tonica => typeof tonica === 'string' && /^[A-G][#b]?$/.test(tonica) ? tonica : 'C'

export function normalizarEscala(escala = {}) {
  return {
    ...(escala.id ? { id: escala.id } : {}),
    tonica: normalizarTonica(escala.tonica),
    tipo: Object.hasOwn(INTERVALOS_ESCALA, escala.tipo) ? escala.tipo : 'mayor',
    orden: Number.isInteger(escala.orden) ? escala.orden : 0,
  }
}

export function etiquetaTipo(tipo) {
  return TIPOS_ESCALA.find((opcion) => opcion.valor === tipo)?.etiqueta ?? TIPOS_ESCALA[0].etiqueta
}

/** Identificación compacta obtenida de la misma escala que genera el gráfico. */
export function tituloEscala(escala) {
  return `${cifrado(escala.tonica)}${escala.tipo === 'menor' ? 'm' : ''} · ${tr(etiquetaTipo(escala.tipo)).split('(')[0].trim()}`
}

export function etiquetaIntervalo(grado, semitonos) {
  const diferencia = alteracionIntervalo(grado, semitonos)
  const prefijo = diferencia < 0 ? '♭'.repeat(-diferencia) : '♯'.repeat(diferencia)
  return prefijo + grado
}

function notasDeEscala(tonica, tipo) {
  const escala = normalizarEscala({ tonica, tipo })
  return componerEscala(escala.tonica, escala.tipo)
}

export function obtenerMarcadoresEscala(tonica, tipo) {
  return new Map(notasDeEscala(tonica, tipo).map(({ nombre, clase, grado, semitonos }, indice) => [NOTAS[clase], {
    nota: nombre,
    grado,
    intervalo: etiquetaIntervalo(grado, semitonos),
    esTonica: indice === 0,
    esNotaBlues: tipo === 'blues' && indice === 3,
  }]))
}

export function obtenerNotasEscala(tonica, tipo) {
  return notasDeEscala(tonica, tipo).map(({ nombre }) => nombre)
}

/** La quinta disminuida que distingue a la Blues menor. */
export function obtenerNotaBlues(tonica) {
  return obtenerNotasEscala(tonica, 'blues')[3]
}

export function notaEnTraste(notaAlAire, traste) {
  const indice = NOTAS.indexOf(notaAlAire)
  if (indice === -1) return null
  return NOTAS[(indice + traste) % NOTAS.length]
}
