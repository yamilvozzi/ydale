import { entradaMusical } from './notacion.js'
import { SUFIJOS_ACORDES } from './formulasAcordes.js'
export { SUFIJOS_ACORDES } from './formulasAcordes.js'

// Las grafías enarmónicas se conservan para buscar con sostenidos o bemoles.
export const RAICES_ACORDES = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B', 'Cb', 'B#', 'E#', 'Fb']

export const CATALOGO_ACORDES = RAICES_ACORDES.flatMap((raiz) => [
  ...SUFIJOS_ACORDES.map((sufijo) => ({ nombre: `${raiz}${sufijo}`, raiz })),
  ...RAICES_ACORDES.map((bajo) => ({ nombre: `${raiz}/${bajo}`, raiz })),
])

export function filtrarAcordes(consulta) {
  const texto = entradaMusical(consulta.trim()).replaceAll('♯', '#').replaceAll('♭', 'b').toLowerCase()
  if (!texto) return CATALOGO_ACORDES
  const raiz = texto.match(/^[a-g][#b]?/)?.[0]
  if (!raiz) return []
  const opciones = CATALOGO_ACORDES.filter((acorde) =>
    acorde.raiz.toLowerCase() === raiz && acorde.nombre.toLowerCase().startsWith(texto)
  )
  // Enter confirma la primera opción. C/E debe preceder a C/Eb.
  const exacta = opciones.findIndex(acorde => acorde.nombre.toLowerCase() === texto)
  if (exacta > 0) opciones.unshift(...opciones.splice(exacta, 1))
  return opciones
}
