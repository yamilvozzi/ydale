import { etiquetaIntervalo } from '../../escalas.js'

export function buscarPosicionesBajo(diapason, acorde, { grupo = 'auto', voces = 'auto' } = {}) {
  if (!acorde) return []
  const [primera, ultima] = grupo.split('-').map(Number)
  const candidatas = diapason.alturas.map((abierta, cuerda) => {
    if (grupo !== 'auto' && (cuerda + 1 < primera || cuerda + 1 > ultima)) return []
    return Array.from({ length: diapason.completos + 1 }, (_, traste) => {
      const midi = abierta + traste
      const clase = midi % 12
      const nota = acorde.notas.find(n => n.clase === clase)
      const extra = acorde.bajo?.clase === clase
      if (voces === '1' ? clase !== acorde.raiz.clase : !nota && !extra) return null
      return { cuerda, traste, midi, nota: nota?.nombre ?? acorde.bajo.nombre, clase,
        esTonica: clase === acorde.raiz.clase }
    }).filter(Boolean)
  })

  const posiciones = []
  if (voces === '1') return candidatas.flat().sort((a, b) => a.midi - b.midi)
    .map(nota => ({ principal: [nota], nombre: acorde.raiz.nombre, completo: true }))

  // En una tríada, la tercera o la suspensión identifica la calidad. Se puede
  // omitir la quinta justa en una díada. Las quintas alteradas se conservan.
  const esenciales = acorde.notas.filter(n => n.esencial &&
    (acorde.notas.length !== 3 || n.intervalo !== 7))
  const maximo = voces === 'auto' ? 4 : Number(voces)
  function buscar(cuerda, notas, minimo, maximoPisado) {
    if (cuerda < 0 || notas.length === maximo) {
      if (notas.length < 2 || (voces !== 'auto' && notas.length !== maximo)) return
      const clases = new Set(notas.map(n => n.clase))
      if (esenciales.some(n => !clases.has(n.clase))) return
      const omitidas = acorde.notas.filter(n => !clases.has(n.clase))
      const grave = notas[0]
      const inversion = grave.clase !== acorde.raiz.clase
      posiciones.push({
        completo: true, omitidas,
        nombre: acorde.nombre + (inversion && !acorde.bajo ? '/' + grave.nota : ''),
        principal: notas.map((n, i) => ({ ...n, esBajo: i === 0 && Boolean(inversion || acorde.bajo) })).reverse(),
      })
      return
    }
    buscar(cuerda - 1, notas, minimo, maximoPisado)
    const anterior = notas.at(-1)
    for (const nota of candidatas[cuerda]) {
      if (notas.some(n => n.clase === nota.clase)) continue
      if (anterior && (nota.midi - anterior.midi < (anterior.midi < 40 ? 5 : 2) ||
        (nota.clase === acorde.bajo?.clase && !acorde.notas.some(n => n.clase === nota.clase)))) continue
      if (!anterior && acorde.bajo && nota.clase !== acorde.bajo.clase) continue
      // No combinar cuerdas al aire con posiciones altas. Limitar la apertura
      // a dos trastes en la parte baja del mástil y a tres desde el octavo.
      const desde = Math.min(minimo, nota.traste)
      const hasta = Math.max(maximoPisado, nota.traste)
      if (hasta - desde > (desde < 8 ? 2 : 3)) continue
      buscar(cuerda - 1, [...notas, nota], desde, hasta)
    }
  }
  buscar(diapason.cuerdas.length - 1, [], Infinity, -Infinity)
  return posiciones.sort((a, b) => a.omitidas.length - b.omitidas.length ||
    Number(!a.principal.at(-1).esTonica) - Number(!b.principal.at(-1).esTonica) ||
    a.principal.at(-1).midi - b.principal.at(-1).midi)
}

export const gradoOmitidoBajo = nota => etiquetaIntervalo(nota.grado + 1, nota.intervalo)
