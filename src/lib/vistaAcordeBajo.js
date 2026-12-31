import { interpretarAcorde } from './analisisAcordes.js'
import { vistaAcorde } from './instrumentos/representacion.js'
import { esBajo } from './instrumentos/registro.js'
import { claseDeNota } from './teoria/notas.js'
import { cifrado } from './notacion.js'
import { gradoOmitidoBajo } from './instrumentos/bajo/acordes.js'
import { tr } from '../i18n/index.js'

export function vocesAcordeBajo(datos) {
  if (!esBajo(datos)) return []
  return vistaAcorde(datos).filas.slice().reverse().flatMap(({ abierta, celdas }) => [
    ...(abierta?.estado === 'aire' ? [abierta.nota] : []),
    ...celdas.filter(c => c.estado === 'presionada' && c.nota).map(c => c.nota),
  ])
}

export function resumenAcordeBajo(datos, notas = vocesAcordeBajo(datos)) {
  if (notas.length < 2) return ''
  const acorde = interpretarAcorde(datos.nombre)
  if (!acorde) return ''
  const clases = notas.map(claseDeNota)
  const omitidas = acorde.notas.filter(n => !clases.includes(n.clase))
  if (!omitidas.length) return ''
  const nombres = clases.map((clase, i) =>
    cifrado(acorde.notas.find(n => n.clase === clase)?.nombre ?? notas[i]))
  return tr('Voces {{v0}} · Sin {{v1}}', { v0: nombres.join(' · '), v1: omitidas.map(gradoOmitidoBajo).join(', ') })
}
