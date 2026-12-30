import { tr } from '../i18n/index.js'
import { actualizarTema } from './actualizarTema.js'
import { tituloEscala } from './escalas.js'
import { normalizarLetraConAnclas } from './anclasEstructura.js'
import { notasActivas, guardarNotas, leerNotas } from './notasConAcordes.js'

export const TIPOS_BLOQUE = [
  { valor: 'intro', etiqueta: 'INTRO' },
  { valor: 'verso', etiqueta: 'VERSO' },
  { valor: 'pre_estribillo', etiqueta: 'PRE-ESTRIBILLO' },
  { valor: 'estribillo', etiqueta: 'ESTRIBILLO' },
  { valor: 'riff', etiqueta: 'RIFF' },
  { valor: 'puente', etiqueta: 'PUENTE' },
  { valor: 'solo', etiqueta: 'SOLO' },
  { valor: 'outro', etiqueta: 'OUTRO' },
  { valor: 'otro', etiqueta: 'OTRO' },
]

export const estructuraVacia = () => ({ version: 1, bloques: [] })
const texto = valor => typeof valor === 'string' ? valor : ''

export function crearBloque(letra = '') {
  return { id: globalThis.crypto.randomUUID(), tipo: 'otro', nombre: '', letra, repeticiones: 1, nota: '' }
}

/** Respeta versos dentro de un párrafo; las líneas vacías separan bloques. */
export function separarParrafos(letra) {
  const limpia = texto(letra).replace(/\r\n?/g, '\n').trim()
  return limpia ? limpia.split(/\n(?:[^\S\n]*\n)+/).map(parrafo => parrafo.trim()) : []
}

export const bloquesDesdeLetra = letra => separarParrafos(letra).map(crearBloque)

export function normalizarEstructura(estructura) {
  if (!Array.isArray(estructura?.bloques)) throw new Error(tr('Formato de estructura inválido.'))
  const ids = new Set()
  return { version: 1, bloques: estructura.bloques.map(bloque => {
    if (!bloque || typeof bloque !== 'object' || Array.isArray(bloque)) throw new Error(tr('Bloque de estructura inválido.'))
    const id = typeof bloque.id === 'string' && bloque.id && !ids.has(bloque.id) ? bloque.id : globalThis.crypto.randomUUID()
    ids.add(id)
    const repeticiones = Number(bloque.repeticiones)
    const { letra, anclas } = normalizarLetraConAnclas(texto(bloque.letra), bloque.anclas)
    return {
      id,
      tipo: TIPOS_BLOQUE.some(tipo => tipo.valor === bloque.tipo) ? bloque.tipo : 'otro',
      nombre: texto(bloque.nombre).trim(),
      letra,
      repeticiones: Number.isSafeInteger(repeticiones) && repeticiones > 0 ? repeticiones : 1,
      nota: texto(bloque.nota).trim(),
      ...(anclas.length ? { anclas } : {}),
    }
  }) }
}

function fijarCifrados(estructura, acordes) {
  if (!acordes.length) return estructura
  const nombres = new Map(acordes.map(acorde => [acorde.id, acorde.nombre.trim() || 'Sin nombre']))
  let cambio = false
  const bloques = estructura.bloques.map(bloque => {
    if (!Array.isArray(bloque?.anclas)) return bloque
    let bloqueCambiado = false
    const anclas = bloque.anclas.map(ancla => {
      const nombre = nombres.get(ancla?.acordeId)
      if (!nombre || (typeof ancla.nombre === 'string' && ancla.nombre.trim())) return ancla
      const { acordeId: _referencia, ...otros } = ancla
      bloqueCambiado = true
      return { ...otros, nombre }
    })
    if (!bloqueCambiado) return bloque
    cambio = true
    return { ...bloque, anclas }
  })
  return cambio ? { ...estructura, bloques } : estructura
}

export function leerEstructura(valor, acordes = []) {
  if (!valor) return estructuraVacia()
  let documento
  try { documento = JSON.parse(valor) } catch { /* El formato anterior era texto libre. */ }
  if (documento && typeof documento === 'object') {
    if (documento.version !== 1) throw new Error(tr('Versión de estructura no compatible.'))
    return fijarCifrados(normalizarEstructura(documento), acordes)
  }
  return { version: 1, bloques: bloquesDesdeLetra(valor) }
}

export const guardarEstructura = estructura => JSON.stringify(normalizarEstructura(estructura))
export const nombreBloque = bloque => bloque.nombre || tr(TIPOS_BLOQUE.find(tipo => tipo.valor === bloque.tipo)?.etiqueta || 'OTRO')

/** Sólo presentación de datos musicales existentes; nada se duplica en JSON. */
export function referenciaEstructura(escalas = []) {
  return escalas.length ? escalas.map(tituloEscala).join(' / ') : '-'
}

export async function guardarEstructuraTema(cliente, temaId, estructura) {
  const valor = guardarEstructura(estructura)
  await actualizarTema(cliente, temaId, { estructura: valor })
  return valor
}

export async function guardarNotasTema(cliente, tema, notas) {
  const valor = guardarNotas(notas)
  const v2 = JSON.parse(valor).version === 2
  const campos = v2 ? { arreglo_v2: valor } : { notas: valor }
  const nombres = new Map(notas.acordes.map(acorde => [acorde.id, acorde.nombre.trim()]))
  const anteriores = leerNotas(notasActivas(tema)).acordes.filter(acorde => nombres.get(acorde.id) !== acorde.nombre.trim())
  function recuperarCifrados(valor) {
    try {
      const estructura = JSON.parse(valor)
      if (estructura?.version !== 1 || !Array.isArray(estructura.bloques)) return null
      const fijada = fijarCifrados(estructura, anteriores)
      return fijada !== estructura ? JSON.stringify(fijada) : null
    } catch {
      return null // Conservar los documentos incompatibles tal como están.
    }
  }

  let actualizadoEn
  if (v2 || (anteriores.length && recuperarCifrados(tema.estructura))) {
    // Evitar que un borrador obsoleto sobrescriba una promoción o un arreglo posterior.
    const { data, error } = await cliente.from('temas').select(v2 ? 'notas,arreglo_v2,estructura,updated_at' : 'notas,estructura,updated_at').eq('id', tema.id).single()
    if (error) throw error
    if (!data?.updated_at || notasActivas(data) !== notasActivas(tema)) {
      throw new Error(tr('Los acordes cambiaron en otra sesión. Volvé a abrir la canción.'))
    }
    actualizadoEn = data.updated_at
    const estructura = recuperarCifrados(data.estructura)
    if (estructura) campos.estructura = estructura
  }
  await actualizarTema(cliente, tema.id, campos, actualizadoEn)
  return campos
}
