import { clavePosicion } from './caged.js'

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
