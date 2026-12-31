import { buscarPosicionesBajo } from './acordes.js'
import { claseDeNota } from '../../teoria/notas.js'
import { componerArpegio } from '../../teoria/acordes.js'
import { componerEscala } from '../../teoria/escalas.js'
import { clavePosicion } from '../diapason.js'
import { crearDigitaciones } from '../digitaciones.js'
import * as editor from '../acorde.js'
import { ventanaAcorde } from '../ventanaAcorde.js'
import { trasladarVoces } from '../transponer.js'
import { propuestaAEditable } from '../propuesta.js'

// Tres posiciones por octava. En Do empiezan en los trastes 0, 4 y 8.
// Cuatro trastes y una extensión permiten cubrir los cinco semitonos entre cuerdas.
const formas = [1, 2, 3].map(numero => ({ numero }))
export function crearAdaptadorBajo({ id, diapason }) {
  const claveDigitacion = (calidad, patron) => id + ':estandar:1:' + calidad + ':' + patron

  function plantilla(notas, numero) {
    if (!notas.length || !formas.some(f => f.numero === numero)) return undefined
    const clases = new Set(notas.map(n => n.clase))
    const inicio = (numero - 1) * 4
    const trastes = Array.from({ length: 5 }, (_, i) => inicio + i)
    return [...diapason.alturas].reverse().map(altura =>
      trastes.filter(t => clases.has((altura + t) % 12)))
  }

  const digitacionOriginal = (calidad, numero) => plantilla(componerArpegio('C', calidad), numero)
  const digitaciones = { ...crearDigitaciones(diapason, digitacionOriginal), claveDigitacion, digitacionOriginal }

  function posiciones(tonica, maximo, obtener) {
    return new Map(formas.map(({ numero }) => {
      const puntos = new Set()
      const filas = obtener(numero)
      for (const { cuerda, fila } of diapason.cuerdas) {
        for (const t of filas[fila]) {
          const primero = ((t + claseDeNota(tonica)) % 12 + 12) % 12
          for (let i = primero; i <= maximo; i += 12) puntos.add(clavePosicion(cuerda, i))
        }
      }
      return [numero, puntos]
    }))
  }

  function patronesEscala(tonica, tipo, maximo = diapason.completos) {
    const notas = componerEscala('C', tipo)
    return posiciones(tonica, maximo, numero => plantilla(notas, numero))
  }

  function activa(calidad, numero, preferencias) {
    return preferencias?.get(claveDigitacion(calidad, numero))?.digitacion ?? digitacionOriginal(calidad, numero)
  }

  function patronesArpegio({ tonica, calidad }, maximo = diapason.completos, preferencias) {
    return posiciones(tonica, maximo, numero => activa(calidad, numero, preferencias))
  }

  function ventanasArpegio({ tonica, calidad }, numeros, maximo, preferencias) {
    if (!numeros.length || numeros.length === formas.length) return null
    return numeros.flatMap(numero => {
      const trastes = activa(calidad, numero, preferencias).flat()
      const inicio = Math.min(...trastes) + claseDeNota(tonica)
      const fin = Math.max(...trastes) + claseDeNota(tonica)
      const ventanas = []
      for (let i = Math.ceil(-fin / 12) * 12; inicio + i <= maximo; i += 12) {
        ventanas.push({ desde: Math.max(0, inicio + i), hasta: Math.min(maximo, fin + i) })
      }
      return ventanas
    })
  }

  const propuestasDelModal = (acorde, filtros) => buscarPosicionesBajo(diapason, acorde, filtros)

  const contexto = { instrumento: id, afinacion: 'estandar' }
  return {
    diapason, ventanaAcorde, trasladarVoces, propuestasDelModal,
    editor: { ...editor, crearAcorde: () => editor.crearAcordePara(contexto) },
    propuestaAEditable: (acorde, propuesta) => propuestaAEditable(acorde, propuesta, contexto),
    formas, patronesEscala, patronesArpegio, ventanasArpegio, digitaciones,
    unirPatrones(patrones, seleccion) {
      if (!seleccion.length || seleccion.length === formas.length) return null
      return new Set(seleccion.flatMap(n => [...patrones.get(n)]))
    },
  }
}
