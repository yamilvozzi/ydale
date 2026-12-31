import { contextoGuardado, esTrompeta } from './instrumentos/registro.js'
import { cifrado } from './notacion.js'
import { tr } from '../i18n/index.js'
import { etiquetaIntervalo, INTERVALOS_ESCALA, normalizarTonica, NOTAS } from './escalas.js'
import { FORMULAS_ACORDES } from './teoria/formulas.js'
import { componerArpegio } from './teoria/acordes.js'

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

export function normalizarArpegio({ id, tonica, calidad, escalaReferencia, contexto } = {}) {
  const referenciaValida = escalaReferencia && normalizarTonica(escalaReferencia.tonica) === escalaReferencia.tonica &&
    Object.hasOwn(INTERVALOS_ESCALA, escalaReferencia.tipo)
  return {
    ...contextoGuardado({ contexto }),
    ...(id ? { id } : {}),
    tonica: normalizarTonica(tonica),
    calidad: calidadesArpegio.has(calidad) || (esTrompeta({ contexto }) && Object.hasOwn(FORMULAS_ACORDES, calidad)) ? calidad : '',
    ...(referenciaValida ? { escalaReferencia: { tonica: escalaReferencia.tonica, tipo: escalaReferencia.tipo } } : {}),
  }
}

export const cifradoArpegio = ({ tonica, calidad }) => cifrado(tonica) + calidad.replace('b5', '♭5')
export const tituloArpegio = arpegio => tr('Arpegio · {{v0}}', { v0: cifradoArpegio(arpegio) })

/** Mapa cromático para el diapasón. La grafía y el grado vienen del acorde. */
export function obtenerMarcadoresArpegio(arpegio) {
  const { tonica, calidad } = normalizarArpegio(arpegio)
  const notas = componerArpegio(tonica, calidad)
  return new Map(notas.map(({ clase, nombre, grado, semitonos }) => [NOTAS[clase], {
    nota: nombre,
    grado,
    intervalo: etiquetaIntervalo(grado, semitonos),
    esTonica: grado === 1,
  }]))
}
