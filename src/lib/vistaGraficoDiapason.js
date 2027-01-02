import { tr } from '../i18n/index.js'
import { esBajo, esSaxo, esViento, instrumentos } from './instrumentos/registro.js'
import { claseDeNota } from './teoria/notas.js'
import { transponerNombreAcorde } from './transposicion.js'
import { clavePosicion } from './instrumentos/diapason.js'

const vistaPredeterminada = { modo: 'Notas', gradosDestacados: [], patronesDestacados: [] }

export function vistaGraficoActual(claveVista, guardada) {
  return guardada?.claveVista === claveVista ? guardada : vistaPredeterminada
}

export function crearMarcadorDiapason(notas, vista, posicionesDestacadas, capaReferencia) {
  return (cuerda, traste, nota) => {
    const marcador = notas.get(nota)
    if (!marcador) return capaReferencia?.(traste, nota) ?? null
    return {
      ...marcador,
      esAtenuada: marcador.esAtenuada || Boolean(posicionesDestacadas && !posicionesDestacadas.has(clavePosicion(cuerda, traste))),
      etiquetaIntervalo: vista.modo === 'Grados' ? marcador.intervalo : undefined,
      gradoDestacado: vista.gradosDestacados.includes(marcador.grado) ? marcador.grado : undefined,
    }
  }
}

export function nombreAcordeResaltado(acorde, tonica) {
  const distancia = claseDeNota(tonica) - claseDeNota(acorde.tonica)
  return distancia ? transponerNombreAcorde(acorde.nombre, distancia) : acorde.nombre
}

export function vistaDiapason(adaptador, notas, vista, patrones, seleccion, capaReferencia) {
  const posicionesDestacadas = patrones && adaptador.unirPatrones(patrones, seleccion)
  const obtenerMarcador = crearMarcadorDiapason(notas, vista, posicionesDestacadas, capaReferencia)
  return { diapason: adaptador.diapason, posicionesDestacadas, obtenerMarcador }
}

export function tituloInstrumental(datos, titulo) {
  if (esViento(datos)) return tr(instrumentos[datos.contexto.instrumento].nombre) + ' · ' + tr('Concierto') + ' ' + titulo
  return esBajo(datos) ? titulo + ' · ' + tr(instrumentos[datos.contexto.instrumento].nombre) : titulo
}

export function instrumentoBreve(datos) {
  if (esSaxo(datos)) return tr('Saxo tenor')
  if (esViento(datos)) return tr('Trompeta')
  return tr(esBajo(datos) ? 'Bajo' : 'Guitarra')
}
