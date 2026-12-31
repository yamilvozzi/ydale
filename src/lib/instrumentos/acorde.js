import { instrumentoDe, esBajo, esTrompeta, contextoGuardado } from './registro.js'

export const TRASTES_PREDETERMINADOS = 4
export const TRASTES_MANUALES_MIN = 2
export const TRASTES_MANUALES_MAX = 7

export function numeroTraste(valor) {
  const texto = String(valor ?? '').trim()
  const numero = Number(texto)
  return /^\d+$/.test(texto) && Number.isSafeInteger(numero) && numero > 0 ? numero : null
}

export function crearAcordePara(contexto) {
  const diapason = instrumentoDe({ contexto }).ficha.diapason
  return {
    ...contextoGuardado({ contexto }),
    id: globalThis.crypto?.randomUUID?.() ?? `acorde-${Date.now()}`,
    nombre: '',
    trastes: Array(TRASTES_PREDETERMINADOS).fill(''),
    posiciones: diapason.posicionesVacias(TRASTES_PREDETERMINADOS),
    tonica: null,
    bajo: null,
  }
}

export const crearAcorde = () => crearAcordePara()

export function normalizarAcorde(acorde = {}) {
  if (!acorde || typeof acorde !== 'object') acorde = {}
  if (esTrompeta(acorde)) {
    return {
      ...contextoGuardado(acorde),
      id: acorde.id ?? globalThis.crypto.randomUUID(),
      nombre: typeof acorde.nombre === 'string' ? acorde.nombre : '',
    }
  }
  const diapason = instrumentoDe(acorde).ficha.diapason
  if (esBajo(acorde) && (!Array.isArray(acorde.posiciones) || acorde.posiciones.length !== diapason.cuerdas.length)) {
    throw new RangeError('Diagrama de bajo inválido')
  }
  const ventanaManual = acorde.ventanaManual === true
  const minimo = ventanaManual ? TRASTES_MANUALES_MIN : TRASTES_PREDETERMINADOS
  const columnas = Array.isArray(acorde.trastes) ? Math.max(minimo, acorde.trastes.length) : TRASTES_PREDETERMINADOS
  const posiciones = diapason.cuerdas.map(({ cuerda }) =>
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
    ...contextoGuardado(acorde),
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

const ESTADOS = ['vacio', 'presionada', 'aire', 'muteada']

// Los índices siempre corresponden a la matriz original, también en la cejuela.
export function editarCelda(acorde, cuerda, traste, modoTonica, cejuela = false) {
  const actual = acorde.posiciones[cuerda][traste]
  const esTonica = acorde.tonica?.cuerda === cuerda && acorde.tonica.traste === traste
  if (modoTonica) {
    if (actual !== (cejuela ? 'aire' : 'presionada')) return acorde
    return { ...acorde, tonica: esTonica ? null : { cuerda, traste } }
  }

  const posiciones = acorde.posiciones.map(fila => [...fila])
  const siguiente = ESTADOS[(ESTADOS.indexOf(actual) + 1) % ESTADOS.length]
  const abierta = siguiente === 'aire' || siguiente === 'muteada'
  if (!cejuela && abierta) posiciones[cuerda].fill('vacio')
  if (siguiente === 'presionada') {
    posiciones[cuerda] = posiciones[cuerda].map(estado =>
      estado === 'aire' || estado === 'muteada' ? 'vacio' : estado)
  }
  posiciones[cuerda][traste] = siguiente
  const quitar = !cejuela && ((esTonica && siguiente !== 'presionada') || (abierta && acorde.tonica?.cuerda === cuerda))
  return { ...acorde, posiciones, tonica: quitar ? null : acorde.tonica }
}
