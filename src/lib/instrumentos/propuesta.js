import { instrumentoDe, esBajo } from './registro.js'
import { crearAcordePara, TRASTES_PREDETERMINADOS } from './acorde.js'

/** Usa el mismo formato para guardar directamente o abrir el editor. */
export function propuestaAEditable(acorde, propuesta, contexto) {
  const editable = crearAcordePara(contexto)
  const notas = [...propuesta.principal, ...(propuesta.bajo ? [propuesta.bajo] : []), ...(propuesta.opcional ? [propuesta.opcional] : [])]
  const pisadas = notas.filter(({ traste }) => traste > 0).map(({ traste }) => traste)
  const inicio = pisadas.length ? Math.min(...pisadas) : 1
  const columnas = Math.max(TRASTES_PREDETERMINADOS, (pisadas.length ? Math.max(...pisadas) : inicio) - inicio + 1)
  const desde = esBajo(editable) ? Math.min(inicio, instrumentoDe(editable).ficha.diapason.completos - columnas + 1) : inicio
  const trastes = Array.from({ length: columnas }, (_, i) => desde + i)
  editable.nombre = propuesta.nombre ?? acorde.nombre
  editable.trastes = trastes.map(String)
  editable.posiciones = editable.posiciones.map(() => Array(columnas).fill('vacio'))
  if (propuesta.completo) {
    for (let cuerda = 0; cuerda < editable.posiciones.length; cuerda++) {
      if (!notas.some(nota => nota.cuerda === cuerda)) editable.posiciones[cuerda][0] = 'muteada'
    }
  }
  for (const nota of notas) {
    const columna = nota.traste === 0 ? 0 : trastes.indexOf(nota.traste)
    editable.posiciones[nota.cuerda][columna] = nota.traste === 0 ? 'aire' : 'presionada'
    if (nota.esTonica && !nota.esBajo) editable.tonica = { cuerda: nota.cuerda, traste: columna }
    if (nota.esBajo) editable.bajo = { cuerda: nota.cuerda, traste: columna }
    if (nota.esOpcional) editable.opcional = { cuerda: nota.cuerda, traste: columna }
  }
  return editable
}
