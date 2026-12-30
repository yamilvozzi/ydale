export function crearDigitaciones(diapason, digitacionOriginal) {
  const ABIERTAS = [...diapason.alturas].reverse()
  const MAX = diapason.completos
  const longitudVentana = 10
  const alturaDigitacion = ({ fila, traste }) => ABIERTAS[fila] + traste
  const iguales = (a, b) => a.fila === b.fila && a.traste === b.traste
  const mismaDigitacion = (a, b) => a.every((fila, i) =>
    fila.length === b[i].length && fila.every((traste, j) => traste === b[i][j]))
  const puntos = (digitacion, traslado = 0) => digitacion.flatMap((trastes, fila) =>
    trastes.map(traste => ({ fila, traste: traste + traslado })))
  const pisable = ({ traste }) => traste >= 0 && traste <= MAX

  function validarDigitacion(calidad, patron, digitacion) {
    const original = digitacionOriginal(calidad, patron)
    if (!original || !Array.isArray(digitacion) || digitacion.length !== ABIERTAS.length) return false
    const cantidad = original.flat().length
    if (!digitacion.every(fila => Array.isArray(fila) && fila.length <= cantidad &&
      fila.every((traste, i) => Number.isSafeInteger(traste) && (i === 0 || traste > fila[i - 1])))) return false
    const alturas = forma => puntos(forma).map(alturaDigitacion).sort((a, b) => a - b)
    const esperadas = alturas(original), actuales = alturas(digitacion)
    return actuales.length === cantidad && actuales.every((altura, i) => altura === esperadas[i])
  }

  /** Elige una repetición completa cercana a la zona media. En digitaciones
   * muy abiertas puede que otra tonalidad sólo tenga repeticiones parciales. */
  function aparicionEditable(digitacion, clase) {
    const trastes = digitacion.flat()
    const minimo = Math.min(...trastes) + clase, maximo = Math.max(...trastes) + clase
    const repeticiones = []
    for (let vuelta = Math.ceil(-maximo / 12); vuelta <= Math.floor((MAX - minimo) / 12); vuelta++) {
      const traslado = clase + vuelta * 12
      const visibles = puntos(digitacion, traslado).filter(pisable)
      if (!visibles.length) continue
      repeticiones.push({ traslado, visibles })
    }
    return repeticiones.sort((a, b) => b.visibles.length - a.visibles.length ||
      Math.abs((minimo + maximo) / 2 + a.traslado - clase - 8) -
      Math.abs((minimo + maximo) / 2 + b.traslado - clase - 8))[0]
  }

  const posicionesEditables = (digitacion, traslado) => puntos(digitacion, traslado).filter(pisable)
  const acotarVentana = inicio => Math.max(0, Math.min(MAX - longitudVentana + 1, inicio))
  function centrarVentana(visibles) {
    const trastes = visibles.map(punto => punto.traste)
    return acotarVentana(Math.floor((Math.min(...trastes) + Math.max(...trastes) - longitudVentana + 1) / 2))
  }

  function alternativasDigitacion(digitacion, traslado, origen) {
    const activos = posicionesEditables(digitacion, traslado)
    if (!activos.some(punto => iguales(punto, origen))) return []
    const altura = alturaDigitacion(origen)
    return ABIERTAS.map((abierta, fila) => ({ fila, traste: altura - abierta }))
      .filter(punto => pisable(punto) && !activos.some(activo => iguales(activo, punto)))
  }

  function sustituirPosicion(digitacion, traslado, origen, destino) {
    if (!alternativasDigitacion(digitacion, traslado, origen).some(punto => iguales(punto, destino))) return digitacion
    const nueva = digitacion.map(fila => [...fila])
    nueva[origen.fila] = nueva[origen.fila].filter(traste => traste !== origen.traste - traslado)
    nueva[destino.fila].push(destino.traste - traslado)
    nueva[destino.fila].sort((a, b) => a - b)
    return nueva
  }

  function recorridoSaltaCuerdas(digitacion) {
    const ordenado = puntos(digitacion).sort((a, b) => alturaDigitacion(a) - alturaDigitacion(b))
    return ordenado.some((punto, i) => i > 0 && punto.fila < ordenado[i - 1].fila)
  }

  return { longitudVentana, alturaDigitacion, mismaDigitacion, validarDigitacion, aparicionEditable, posicionesEditables, acotarVentana, centrarVentana, alternativasDigitacion, sustituirPosicion, recorridoSaltaCuerdas }
}
