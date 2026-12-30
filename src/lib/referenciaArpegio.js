import { cifrado } from './notacion.js'
import { tr } from '../i18n/index.js'
import { representacionDe } from './instrumentos/representacion.js'
import { obtenerMarcadoresEscala } from './escalas.js'

const nombresEscala = {
  mayor: 'mayor',
  menor: 'menor',
  lidio: 'lidia',
  mixolidio: 'mixolidia',
  dorico: 'dórica',
  frigio: 'frigia',
  locrio: 'locria',
  pentatonica_mayor: 'pentatónica mayor',
  pentatonica_menor: 'pentatónica menor',
  blues: 'blues menor',
}

export const nombreEscalaReferencia = ({ tonica, tipo }) => `${cifrado(tonica)} ${tr(nombresEscala[tipo])}`

export function crearCapaReferencia(arpegio, notasArpegio, patronesActivos = [], maxTraste = representacionDe(arpegio).diapason.trastes, preferencias) {
  if (!arpegio.escalaReferencia) return undefined
  const { tonica, tipo } = arpegio.escalaReferencia
  const complementarias = new Map()
  // Ambos mapas usan la misma clave cromática, incluso si la nota tiene otra grafía.
  for (const [altura, { nota }] of obtenerMarcadoresEscala(tonica, tipo)) {
    if (!notasArpegio.has(altura)) complementarias.set(altura, { nota, esReferencia: true })
  }
  const ventanas = representacionDe(arpegio).ventanasArpegio(arpegio, patronesActivos, maxTraste, preferencias)
  return (traste, altura) => {
    if (traste < 0 || traste > maxTraste) return undefined
    if (ventanas && !ventanas.some(({ desde, hasta }) => traste >= desde && traste <= hasta)) return undefined
    return complementarias.get(altura)
  }
}
