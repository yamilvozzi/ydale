import { saxoTenor } from './saxoTenor.js'
import { trompeta } from './trompeta.js'
import { bajo4, bajo5 } from './bajo/modelo.js'
import { guitarra } from './guitarra/modelo.js'

export const instrumentos = { guitarra, bajo4, bajo5, [trompeta.id]: trompeta, [saxoTenor.id]: saxoTenor }
const legado = Object.freeze({ instrumento: 'guitarra', afinacion: 'estandar' })

// Sólo al crear. Se copian identificadores, nunca una referencia al perfil mutable.
export function contextoInicial(perfil, eleccion = {}, heredado = {}) {
  // Una selección explícita prevalece sobre la del arreglo o canción.
  const id = eleccion.instrumento ?? heredado.instrumento
  if (id != null && !Object.hasOwn(instrumentos, id)) return null
  const instrumento = id ?? (Object.hasOwn(instrumentos, perfil?.principal) ? perfil.principal : legado.instrumento)
  const ficha = instrumentos[instrumento]
  const propia = eleccion.afinacion ?? (heredado.instrumento === instrumento ? heredado.afinacion : undefined)
  if (propia != null) return Object.hasOwn(ficha.afinaciones, propia) ? { instrumento, afinacion: propia } : null
  const valor = perfil?.afinaciones?.[instrumento]
  return { instrumento, afinacion: Object.hasOwn(ficha.afinaciones, valor) ? valor : ficha.afinacionInicial }
}

// v1 siempre implica guitarra estándar. Un contexto explícito desconocido no se
// debe abrir con otra afinación. El contexto se resuelve por elemento, no globalmente.
export function instrumentoDe(elemento) {
  const { instrumento, afinacion } = elemento?.contexto ?? legado
  if (!Object.hasOwn(instrumentos, instrumento)) return null
  const ficha = instrumentos[instrumento]
  if (!Object.hasOwn(ficha.afinaciones, afinacion)) return null
  return { ficha, afinacion }
}

export function contextoGuardado(elemento) {
  if (elemento?.contexto == null) return {}
  const instrumento = instrumentoDe(elemento)
  if (!instrumento) throw new RangeError('Contexto instrumental no compatible')
  return { contexto: { instrumento: instrumento.ficha.id, afinacion: instrumento.afinacion } }
}

export const esBajo = elemento => [bajo4.id, bajo5.id].includes(elemento?.contexto?.instrumento)

export function conContexto(datos) {
  return { ...datos, contexto: datos.contexto ?? { ...legado } }
}

export const esTrompeta = datos => datos?.contexto?.instrumento === trompeta.id

export const esSaxo = datos => datos?.contexto?.instrumento === saxoTenor.id
export const esViento = datos => esTrompeta(datos) || esSaxo(datos)
