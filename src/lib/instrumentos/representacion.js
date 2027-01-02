import { saxoTenor, llaves } from './saxoTenor.js'
import { interpretarAcorde } from '../analisisAcordes.js'
import { claseDeNota } from '../teoria/notas.js'
import { trompeta, pistones } from './trompeta.js'
import { crearAdaptadorBajo } from './bajo/adaptador.js'
import { bajo4, bajo5 } from './bajo/modelo.js'
import { instrumentoDe, contextoInicial } from './registro.js'
import { estandar } from './guitarra/adaptador.js'

const adaptadores = {
  [saxoTenor.id]: { Bb: llaves },
  [trompeta.id]: { Bb: pistones },
  guitarra: { estandar },
  bajo4: { estandar: crearAdaptadorBajo(bajo4) },
  bajo5: { estandar: crearAdaptadorBajo(bajo5) },
}

export function representacionDe(elemento) {
  const contexto = instrumentoDe(elemento)
  if (!contexto) return null
  return adaptadores[contexto.ficha.id]?.[contexto.afinacion] ?? null
}

export function representacionInicial(perfil, eleccion, heredado) {
  const contexto = contextoInicial(perfil, eleccion, heredado)
  return contexto && representacionDe({ contexto })
}

// Las columnas visibles y las referencias de edición apuntan a índices distintos.
// Tanto React como el SVG de impresión consumen las mismas celdas.
export function vistaAcorde(acorde, editable = false) {
  const { diapason, ventanaAcorde } = representacionDe(acorde)
  const { trastes, indicesPorCuerda } = ventanaAcorde(acorde, editable)
  const analisis = interpretarAcorde(acorde.nombre)
  function grafia(nota) {
    if (!analisis || !nota) return nota
    const clase = claseDeNota(nota)
    if (analisis.bajo?.clase === clase) return analisis.bajo.nombre
    return analisis.notas.find(n => n.clase === clase)?.nombre ?? nota
  }
  const filas = acorde.posiciones.map((fila, cuerda) => {
    function celda(traste, nota) {
      const coincide = dato => dato?.cuerda === cuerda && dato.traste === traste
      return {
        traste, nota: grafia(nota), estado: fila[traste] ?? 'vacio',
        esTonica: coincide(acorde.tonica), esOpcional: coincide(acorde.opcional), esBajo: coincide(acorde.bajo),
      }
    }
    const indice = fila.findIndex(estado => estado === 'aire' || estado === 'muteada')
    const abierta = indice < 0 ? null : { ...celda(indice, diapason.nota(cuerda, 0)), indice }
    const celdas = indicesPorCuerda[cuerda].map((traste, columna) => {
      const numero = trastes[columna].trim()
      const nota = /^\d+$/.test(numero) ? diapason.nota(cuerda, Number(numero)) : null
      return { ...celda(traste, nota), numero }
    })
    return { abierta, celdas }
  })
  return { trastes, filas }
}
