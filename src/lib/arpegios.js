import { cifrado } from './notacion.js'
import { tr } from '../i18n/index.js'
import { etiquetaIntervalo, INTERVALOS_ESCALA, normalizarTonica, NOTAS } from './escalas.js'
import { interpretarAcorde } from './generadorAcordes.js'

export const TRIADAS_ARPEGIO = [
  { calidad: '', etiqueta: 'Mayor' },
  { calidad: 'm', etiqueta: 'Menor' },
  { calidad: 'dim', etiqueta: 'Disminuido' },
  { calidad: 'aug', etiqueta: 'Aumentado' },
]
export const SEPTIMAS_ARPEGIO = [
  { calidad: '7', etiqueta: 'Séptima dominante' },
  { calidad: 'maj7', etiqueta: 'Séptima mayor' },
  { calidad: 'm7', etiqueta: 'Séptima menor' },
  { calidad: 'm7b5', etiqueta: 'Semidisminuido' },
  { calidad: 'dim7', etiqueta: 'Séptima disminuida' },
]
const calidadesArpegio = new Set([...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO].map(({ calidad }) => calidad))

export function normalizarArpegio({ id, tonica, calidad, escalaReferencia } = {}) {
  const referenciaValida = escalaReferencia && normalizarTonica(escalaReferencia.tonica) === escalaReferencia.tonica &&
    Object.hasOwn(INTERVALOS_ESCALA, escalaReferencia.tipo)
  return {
    ...(id ? { id } : {}),
    tonica: normalizarTonica(tonica),
    calidad: calidadesArpegio.has(calidad) ? calidad : '',
    ...(referenciaValida ? { escalaReferencia: { tonica: escalaReferencia.tonica, tipo: escalaReferencia.tipo } } : {}),
  }
}

export const cifradoArpegio = ({ tonica, calidad }) => cifrado(tonica) + calidad.replace('b5', '♭5')
export const tituloArpegio = arpegio => tr('Arpegio · {{v0}}', { v0: cifradoArpegio(arpegio) })

/** Mapa cromático para el diapasón. La grafía y el grado vienen del acorde. */
export function obtenerMarcadoresArpegio(arpegio) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  const { notas } = interpretarAcorde(tonica + calidad)
  return new Map(notas.map(({ clase, nombre, grado, intervalo }) => [NOTAS[clase], {
    nota: nombre,
    grado: grado + 1,
    intervalo: etiquetaIntervalo(grado + 1, intervalo),
    esTonica: grado === 0,
  }]))
}
