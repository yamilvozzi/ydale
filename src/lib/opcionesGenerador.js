import { generarPosiciones, propuestaAEditable } from './generadorAcordes.js'
import { NOTAS } from './escalas.js'

export function propuestasPizarra(acorde, opciones = {}) {
  const propuestas = propuestasDelModal(acorde, { ...opciones, evitarDuplicarBajoAjeno: true })
  // AUTO mezcla grupos de tres y cuatro cuerdas. En igualdad de zona,
  // favorecer las voces completas, sin sacrificar comodidad por densidad.
  return propuestas.sort((a, b) => a.distancia - b.distancia ||
    Number(a.compleja) - Number(b.compleja) ||
    a.omisiones.length - b.omisiones.length ||
    a.perdida - b.perdida ||
    (opciones.completo ? a.conocida - b.conocida : 0) ||
    a.dificultad - b.dificultad || a.ancla - b.ancla)
}

export function editarPosicion(acorde, propuesta, claseBajo) {
  const editable = propuestaAEditable(acorde, propuesta)
  if (claseBajo == null || acorde.bajo || claseBajo === acorde.raiz.clase) return editable
  const grave = propuesta.principal.at(-1)
  // Sólo un filtro de bajo explícito cambia el cifrado del usuario.
  const nombre = grave.nota.length > 2 ? NOTAS[grave.clase] : grave.nota
  editable.nombre += '/' + nombre
  editable.bajo = { cuerda: grave.cuerda, traste: grave.traste === 0 ? 0 : editable.trastes.indexOf(String(grave.traste)) }
  return editable
}

export function describirPosicion(acorde, propuesta) {
  if (!propuesta) return null
  const voces = [...propuesta.principal].reverse()
  if (propuesta.bajo) voces.unshift(propuesta.bajo)
  const bajo = voces[0]
  const indice = acorde.notas.findIndex(n => n.clase === bajo.clase)
  const porTerceras = acorde.notas.every((nota, i) => nota.grado === i * 2)
  const inversion = indice === 0 ? 'Fundamental'
    : porTerceras && indice > 0 && indice <= 3 ? `${indice}ª inversión` : 'Bajo'
  const trastes = [...voces, ...(propuesta.opcional ? [propuesta.opcional] : [])].map(n => n.traste)
  const inicio = Math.min(...trastes)
  const fin = Math.max(...trastes, Math.max(1, inicio) + 3)
  return { voces, bajo, inversion, ventana: { inicio, fin } }
}

// Adaptador de interfaz: AUTO permite recorrer ambas búsquedas originales.
// Alterna las listas conservando todas las propuestas y su orden relativo.
export function propuestasDelModal(acorde, { cuerdas = 'AUTO', ...opciones } = {}) {
  if (opciones.completo || cuerdas !== 'AUTO') {
    return generarPosiciones(acorde, { ...opciones, cuerdas, cantidadCuerdas: cuerdas === 'AUTO' ? 3 : cuerdas.split('–').length })
  }
  const tres = generarPosiciones(acorde, { ...opciones, cuerdas, cantidadCuerdas: 3 })
  const cuatro = generarPosiciones(acorde, { ...opciones, cuerdas, cantidadCuerdas: 4 })
  return Array.from({ length: Math.max(tres.length, cuatro.length) }, (_, i) => [tres[i], cuatro[i]].filter(Boolean)).flat()
}
