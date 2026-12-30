import { contextoGuardado } from './instrumentos/registro.js'
import { cifrado } from './notacion.js'
import { tr } from '../i18n/index.js'
import { NOTAS, alteracionIntervalo } from './teoria/notas.js'
import { INTERVALOS_ESCALA, componerEscala } from './teoria/escalas.js'
export { NOTAS, INTERVALOS_ESCALA }

// API histórica de guitarra.
import { diapason } from './instrumentos/guitarra/modelo.js'
export { notaEnTraste } from './instrumentos/diapason.js'
export const { afinacion: AFINACION, trastes: CANTIDAD_TRASTES, completos: TRASTES_DIAPASON_COMPLETO,
  puntos: PUNTOS_DE_TRASTE, referencias: TRASTES_DE_REFERENCIA } = diapason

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
    ...contextoGuardado(escala),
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
