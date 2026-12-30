import { normalizarArpegio } from './arpegios.js'

import { normalizarAcorde } from './instrumentos/guitarra/acorde.js'
export * from './instrumentos/guitarra/acorde.js'

const VERSION = 1

// Esquema propio del documento de Repertorio; no carga ni altera el modelo
// de Pizarra. Sólo referencias: la digitación sigue viviendo en acordes.
function normalizarBloquesRepertorio(bloques, acordes) {
  const disponibles = new Set(acordes.map(a => a.id))
  const usados = new Set(), ids = new Set()
  if (!Array.isArray(bloques)) return []
  return bloques.flatMap(bloque => {
    const columna = bloque?.columna ?? 'izquierda'
    if (!bloque || typeof bloque.id !== 'string' || !bloque.id || ids.has(bloque.id) ||
        typeof bloque.titulo !== 'string' || !Number.isSafeInteger(bloque.repeticiones) || bloque.repeticiones < 1 ||
        !['izquierda', 'derecha'].includes(columna)) return []
    const partes = bloque.tipo === 'libre' ? [bloque.acordes] : bloque.tipo === 'compases' ? bloque.compases : null
    if (!Array.isArray(partes) || !partes.length || partes.length > 256 || !partes.every(Array.isArray)) return []
    ids.add(bloque.id)
    const secciones = partes.map(lista => lista.flatMap(entrada => {
      if (!entrada || !disponibles.has(entrada.id) || usados.has(entrada.id)) return []
      usados.add(entrada.id)
      return [{ id: entrada.id }]
    }))
    return [{ id: bloque.id, titulo: bloque.titulo, tipo: bloque.tipo, repeticiones: bloque.repeticiones, columna,
      ...(bloque.tipo === 'libre' ? { acordes: secciones[0] } : { compases: secciones }) }]
  })
}

function arpegiosDeNotas(datos) {
  if (!Array.isArray(datos.arpegios)) return {}
  const vistos = new Set()
  const arpegios = datos.arpegios.flatMap(arpegio => {
    if (typeof arpegio?.id !== 'string' || !arpegio.id || vistos.has(arpegio.id)) return []
    vistos.add(arpegio.id)
    return [normalizarArpegio(arpegio)]
  })
  return arpegios.length ? { arpegios } : {}
}

/**
 * `notas` era un campo de texto antes de que existieran los diagramas. Para no
 * requerir una migración de la base ni perder notas ya cargadas, el campo acepta
 * el texto histórico y, cuando hace falta, un pequeño documento JSON.
 */
export function leerNotas(valor) {
  if (!valor) return { version: VERSION, texto: '', acordes: [] }

  try {
    const datos = JSON.parse(valor)
    if (
      datos &&
      typeof datos === 'object' &&
      Array.isArray(datos.acordes) &&
      typeof datos.texto === 'string'
    ) {
      const acordes = datos.acordes.filter((acorde) => acorde && typeof acorde === 'object' && !Array.isArray(acorde)).map(normalizarAcorde)
      return {
        version: VERSION,
        texto: datos.texto,
        acordes,
        ...(datos.bloquesAcordes ? { bloquesAcordes: normalizarBloquesRepertorio(datos.bloquesAcordes, acordes) } : {}),
        ...arpegiosDeNotas(datos),
      }
    }
  } catch {
    // Las notas creadas antes de esta mejora son texto plano.
  }

  return { version: VERSION, texto: valor, acordes: [] }
}

export function guardarNotas(datos) {
  return JSON.stringify({
    version: VERSION,
    texto: datos.texto ?? '',
    acordes: (datos.acordes ?? []).map(normalizarAcorde),
    ...(datos.bloquesAcordes ? { bloquesAcordes: normalizarBloquesRepertorio(datos.bloquesAcordes, datos.acordes ?? []) } : {}),
    ...arpegiosDeNotas(datos),
  })
}
