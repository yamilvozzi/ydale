import { normalizarAcorde, TRASTES_PREDETERMINADOS } from './acorde.js'
import { instrumentoDe, esBajo } from './registro.js'

/** Traslada las voces existentes en las mismas cuerdas, también las al aire.
 * Si bajar cruzaría la cejuela, mueve el conjunto a la octava equivalente.
 * No regenera el acorde: conserva inversiones, voces opcionales y dibujos.
 */
export function trasladarVoces(acorde, semitonos) {
  const diapason = instrumentoDe(acorde).ficha.diapason
  const notas = acorde.posiciones.flatMap((fila, cuerda) => fila.flatMap((estado, columna) => {
    if (!['presionada', 'aire'].includes(estado)) return []
    const numero = String(acorde.trastes[columna]).trim()
    if (estado === 'presionada' && (!/^\d+$/.test(numero) || !Number.isSafeInteger(Number(numero)) || Number(numero) < 1)) {
      return null
    }
    return [{ cuerda, columna, traste: estado === 'aire' ? 0 : Number(numero) }]
  }))
  if (notas.includes(null)) return null
  if (!notas.length) return { ...acorde }
  const minimo = Math.min(...notas.map(nota => nota.traste))
  // En bajo mantener el registro, desplazando por octavas solo al salir de la tesitura.
  let traslado = semitonos - Math.floor((minimo + semitonos) / 12) * 12
  if (esBajo(acorde)) {
    const maximo = Math.max(...notas.map(n => n.traste))
    const inferior = Math.ceil((-minimo - semitonos) / 12)
    const superior = Math.floor((diapason.completos - maximo - semitonos) / 12)
    if (inferior > superior) return null
    traslado = semitonos + 12 * Math.max(inferior, Math.min(0, superior))
  }
  const trasladadas = notas.map(nota => ({ ...nota, traste: nota.traste + traslado }))
  const pisadas = [...new Set(trasladadas.filter(nota => nota.traste > 0).map(nota => nota.traste))].sort((a, b) => a - b)
  let inicio = pisadas[0] ?? 1
  const span = (pisadas.at(-1) ?? inicio) - inicio + 1
  const cantidadBase = acorde.ventanaManual ? acorde.trastes.length : TRASTES_PREDETERMINADOS
  if (esBajo(acorde)) inicio = Math.min(inicio, diapason.completos - cantidadBase + 1)
  // Los dibujos libres pueden usar trastes no consecutivos. No inventar ni
  // descartar notas para forzarlos dentro de una ventana de cinco columnas.
  const trastes = span <= (acorde.ventanaManual ? cantidadBase : 5)
    ? Array.from({ length: Math.max(cantidadBase, span) }, (_, i) => inicio + i)
    : [...pisadas]
  while (trastes.length < cantidadBase) trastes.push(trastes.at(-1) + 1)
  const posiciones = diapason.posicionesVacias(trastes.length)
  for (const [cuerda, fila] of acorde.posiciones.entries()) {
    if (fila.includes('muteada')) posiciones[cuerda][0] = 'muteada'
  }
  const referencias = { tonica: null, bajo: null, ...(acorde.opcional ? { opcional: null } : {}) }
  for (const nota of trasladadas) {
    const columna = nota.traste === 0 ? 0 : trastes.indexOf(nota.traste)
    posiciones[nota.cuerda][columna] = nota.traste === 0 ? 'aire' : 'presionada'
    for (const campo of Object.keys(referencias)) {
      if (acorde[campo]?.cuerda === nota.cuerda && acorde[campo]?.traste === nota.columna) {
        referencias[campo] = { cuerda: nota.cuerda, traste: columna }
      }
    }
  }
  return normalizarAcorde({ ...acorde, trastes: trastes.map(String), posiciones, ...referencias })
}
