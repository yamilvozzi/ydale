import { diapason } from './modelo.js'
import { FORMAS_CAGED, unionPatronesCaged } from './caged.js'
import { patronesCagedEscala } from './cagedEscalas.js'
import { patronesCagedArpegio, ventanasCagedArpegio, claveDigitacion, digitacionOriginal } from './cagedArpegios.js'
import * as digitaciones from './digitacionesArpegio.js'
import { trasladarVoces } from './transponer.js'
import { ventanaAcorde } from './ventanaAcorde.js'
import * as editor from './acorde.js'
import { propuestaAEditable, GRUPOS_CUERDAS, GRUPOS_CUERDAS_4, ZONAS } from './generadorAcordes.js'
import { propuestasDelModal } from './opcionesGenerador.js'

export const estandar = {
  diapason, editor, ventanaAcorde, trasladarVoces,
  propuestasDelModal, propuestaAEditable,
  grupos: ['AUTO', ...Object.keys(GRUPOS_CUERDAS), ...Object.keys(GRUPOS_CUERDAS_4)],
  zonas: Object.keys(ZONAS),
  formas: FORMAS_CAGED, unirPatrones: unionPatronesCaged,
  patronesEscala: patronesCagedEscala, patronesArpegio: patronesCagedArpegio,
  ventanasArpegio: ventanasCagedArpegio,
  digitaciones: { ...digitaciones, claveDigitacion, digitacionOriginal },
}
