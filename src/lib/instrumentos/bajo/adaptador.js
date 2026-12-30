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

  // Tríadas próximas en las tres cuerdas superiores. Evitar voces cerradas
  // en el registro grave, extensiones grandes y bajos ajenos a la tríada.
  function propuestasDelModal(acorde) {
    if (acorde?.notas.length !== 3) return []
    const resultados = []
    for (let inicio = 5; inicio <= diapason.completos; inicio++) {
      const voces = [2, 1, 0].map(cuerda => {
        const opciones = []
        for (let t = inicio; t <= Math.min(inicio + 3, diapason.completos); t++) {
          const midi = diapason.alturas[cuerda] + t
          const nota = acorde.notas.find(n => n.clase === midi % 12)
          if (nota) opciones.push({ cuerda, traste: t, midi, nota: nota.nombre, clase: nota.clase,
            esTonica: nota.clase === acorde.raiz.clase, esBajo: Boolean(acorde.bajo) && cuerda === 2 })
        }
        return opciones
      })
      for (const a of voces[0]) for (const d of voces[1]) for (const g of voces[2]) {
        if (acorde.bajo && a.clase !== acorde.bajo.clase) continue
        if (Math.min(a.traste, d.traste, g.traste) !== inicio || d.midi - a.midi < 3 || g.midi - d.midi < 3) continue
        if (new Set([a.clase, d.clase, g.clase]).size !== 3) continue
        if (inicio < 8 && Math.max(a.traste, d.traste, g.traste) - inicio > 2) continue
        resultados.push({ principal: [g, d, a], completo: true })
      }
    }
    return resultados.sort((a, b) => Number(b.principal[2].esTonica) - Number(a.principal[2].esTonica))
  }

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
