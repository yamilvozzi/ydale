import { normalizarArpegio } from './arpegios.js'

const VERSION = 1
const TRASTES_PREDETERMINADOS = 4
export const TRASTES_MANUALES_MIN = 2
export const TRASTES_MANUALES_MAX = 7

export function numeroTraste(valor) {
  const texto = String(valor ?? '').trim()
  const numero = Number(texto)
  return /^\d+$/.test(texto) && Number.isSafeInteger(numero) && numero > 0 ? numero : null
}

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

export function crearAcorde() {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `acorde-${Date.now()}`,
    nombre: '',
    trastes: Array(TRASTES_PREDETERMINADOS).fill(''),
    posiciones: Array.from({ length: 6 }, () => Array(TRASTES_PREDETERMINADOS).fill('vacio')),
    tonica: null,
    bajo: null,
  }
}

export function normalizarAcorde(acorde = {}) {
  if (!acorde || typeof acorde !== 'object') acorde = {}
  const ventanaManual = acorde.ventanaManual === true
  const minimo = ventanaManual ? TRASTES_MANUALES_MIN : TRASTES_PREDETERMINADOS
  const columnas = Array.isArray(acorde.trastes) ? Math.max(minimo, acorde.trastes.length) : TRASTES_PREDETERMINADOS
  const posiciones = Array.from({ length: 6 }, (_, cuerda) =>
    Array.from({ length: columnas }, (_, traste) => {
      const estado = acorde.posiciones?.[cuerda]?.[traste]
      return ['presionada', 'aire', 'muteada'].includes(estado) ? estado : 'vacio'
    })
  )
  function referenciaValida(referencia) {
    if (!referencia) return null
    const { cuerda, traste } = referencia
    return Number.isInteger(cuerda) && Number.isInteger(traste) &&
      ['presionada', 'aire'].includes(posiciones[cuerda]?.[traste])
      ? { cuerda, traste } : null
  }

  return {
    id: acorde.id ?? globalThis.crypto?.randomUUID?.() ?? `acorde-${Date.now()}`,
    nombre: typeof acorde.nombre === 'string' ? acorde.nombre : '',
    trastes: Array.from({ length: columnas }, (_, indice) => String(acorde.trastes?.[indice] ?? '')),
    posiciones,
    ...(ventanaManual ? { ventanaManual } : {}),
    tonica: referenciaValida(acorde.tonica),
    bajo: referenciaValida(acorde.bajo),
    // Metadato opcional del mismo JSON; los acordes históricos no cambian.
    ...(acorde.opcional ? { opcional: referenciaValida(acorde.opcional) } : {}),
  }
}

export function ultimoTrasteOcupado(acorde) {
  return acorde.posiciones.some(fila => fila.at(-1) !== 'vacio')
}

export function redimensionarAcorde(acorde, paso) {
  const cantidad = acorde.trastes.length
  if (paso === -1 && cantidad > TRASTES_MANUALES_MIN && !ultimoTrasteOcupado(acorde)) {
    return {
      ...acorde,
      ventanaManual: true,
      trastes: acorde.trastes.slice(0, -1),
      posiciones: acorde.posiciones.map(fila => fila.slice(0, -1)),
    }
  }
  if (paso === 1 && cantidad < TRASTES_MANUALES_MAX) {
    const indice = acorde.trastes.findLastIndex(traste => numeroTraste(traste) !== null)
    const siguiente = indice < 0 ? '' : String(numeroTraste(acorde.trastes[indice]) + cantidad - indice)
    return {
      ...acorde,
      ventanaManual: true,
      trastes: [...acorde.trastes, siguiente],
      posiciones: acorde.posiciones.map(fila => [...fila, 'vacio']),
    }
  }
  return acorde
}

export function numerarTrasteAcorde(acorde, indice, valor) {
  const trastes = [...acorde.trastes]
  const anterior = numeroTraste(trastes[0])
  const inicio = numeroTraste(valor)
  // El primero sirve de referencia cuando la numeración es consecutiva o está vacía.
  // Una numeración libre conserva sus etiquetas individuales.
  if (acorde.ventanaManual && indice === 0 &&
      trastes.slice(1).every((traste, i) => !traste.trim() || (anterior !== null && numeroTraste(traste) === anterior + i + 1))) {
    for (let i = 1; i < trastes.length; i += 1) trastes[i] = inicio === null ? '' : String(inicio + i)
  }
  trastes[indice] = valor
  return { ...acorde, trastes }
}
