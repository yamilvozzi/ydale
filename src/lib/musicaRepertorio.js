import { tr } from '../i18n/index.js'
import { normalizarEscala, TIPOS_ESCALA } from './escalas.js'
import { notasActivas, leerNotas, normalizarAcorde } from './notasConAcordes.js'
import { interpretarAcorde } from './analisisAcordes.js'
import { normalizarArpegio } from './arpegios.js'

const normalizarTexto = texto => texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('_', ' ')

function escalaDeReferencia(tema, opcional) {
  if (!tema.tonalidad?.trim()) return null
  const tonalidad = interpretarAcorde(tema.tonalidad)
  const nombreTipo = normalizarTexto(tema.escala_nombre ?? '')
  const tipo = TIPOS_ESCALA.find(opcion => [opcion.valor, opcion.etiqueta, opcion.etiqueta.split('(')[0]].some(nombre => normalizarTexto(nombre) === nombreTipo))?.valor
    ?? (nombreTipo === 'menor natural' ? 'menor' : null)
    ?? (!nombreTipo && tonalidad ? tonalidad.calidad === 'm' ? 'menor' : 'mayor' : null)
  if (!tonalidad || !['', 'm'].includes(tonalidad.calidad) || tonalidad.bajo || !tipo) {
    if (opcional) return null
    throw new Error(tr('Esa referencia de tonalidad o escala no es compatible. Agregá un diagrama en la pestaña ESCALA del tema y volvé a intentar.'))
  }
  return normalizarEscala({ tonica: tonalidad.raiz.nombre, tipo })
}

/** Sólo datos musicales; la referencia escrita se usa si no hay diagramas. */
export function prepararMusicaTema(tema, escalas) {
  const diagramas = escalas.map(normalizarEscala)
  const { acordes, arpegios = [] } = leerNotas(notasActivas(tema))
  const referencia = diagramas.length ? null : escalaDeReferencia(tema, arpegios.length > 0)
  return {
    nombre: tema.nombre,
    escalas: referencia ? [referencia] : diagramas,
    acordes,
    arpegios,
  }
}

/** Esta ruta de lectura nunca recibe ni ejecuta funciones de escritura. */
export async function leerMusicaTema(cliente, temaId) {
  const [tema, escalas] = await Promise.all([
    cliente.from('temas').select('id,nombre,tonalidad,escala_nombre,notas,arreglo_v2').eq('id', temaId).single(),
    cliente.from('escalas').select('id,tonica,tipo,orden,contexto').eq('tema_id', temaId)
      .order('orden', { ascending: true }).order('created_at', { ascending: true }),
  ])
  if (tema.error || escalas.error || !tema.data || tema.data.id !== temaId || !Array.isArray(escalas.data)) {
    throw new Error(tr('No se pudo cargar la información musical del tema. Revisá la conexión e intentá de nuevo.'))
  }
  return prepararMusicaTema(tema.data, escalas.data)
}

/** Copias sin referencias compartidas, IDs de origen ni metadatos del tema. */
export function copiarMusicaAPizarra(musica) {
  const elementos = [
    ...musica.escalas.map(escala => ({ tipo: 'escala', datos: normalizarEscala({ ...escala, id: globalThis.crypto.randomUUID() }) })),
    ...(musica.arpegios ?? []).map(arpegio => ({ tipo: 'arpegio', datos: normalizarArpegio({ ...arpegio, id: globalThis.crypto.randomUUID() }) })),
    ...musica.acordes.map(acorde => ({ tipo: 'acorde', datos: normalizarAcorde({ ...acorde, id: globalThis.crypto.randomUUID() }) })),
  ]
  if (!elementos.length) throw new Error(tr('Este tema no tiene diagramas para cargar.'))
  return { version: elementos.some(e => e.datos.contexto) ? 2 : 1, elementos }
}
