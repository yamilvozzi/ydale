import { digitacionOriginal } from './cagedArpegios.js'
import { diapason } from './modelo.js'

import { crearDigitaciones } from '../digitaciones.js'

export const { longitudVentana, alturaDigitacion, mismaDigitacion, validarDigitacion, aparicionEditable, posicionesEditables, acotarVentana, centrarVentana, alternativasDigitacion, sustituirPosicion, recorridoSaltaCuerdas } = crearDigitaciones(diapason, digitacionOriginal)
