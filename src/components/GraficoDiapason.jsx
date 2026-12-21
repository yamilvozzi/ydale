import { useState } from 'react'
import Diapason from './Diapason'
import { clavePosicion, FORMAS_CAGED, unionPatronesCaged } from '../lib/caged'

const vistaPredeterminada = { modo: 'Notas', gradosDestacados: [], patronesDestacados: [] }
const gradosResaltables = [3, 5, 7]
const alternar = (valores, valor) => valores.includes(valor)
  ? valores.filter(actual => actual !== valor)
  : [...valores, valor]

export default function GraficoDiapason({ claveVista, etiqueta, etiquetaVisualizacion, cantidadTrastes, notas, patrones, patronesActivos,
  onPatrones, vistaGrafico, onVistaGrafico, capaReferencia, acordeActivo, onQuitarAcorde, children }) {
  const [vistaLocal, setVistaLocal] = useState(() => ({ claveVista, ...vistaPredeterminada }))
  const guardada = onVistaGrafico ? vistaGrafico : vistaLocal
  const vista = guardada?.claveVista === claveVista ? guardada : vistaPredeterminada
  if (!onVistaGrafico && vistaLocal.claveVista !== claveVista) setVistaLocal({ claveVista, ...vistaPredeterminada })
  const cambiarVista = cambios => (onVistaGrafico ?? setVistaLocal)({ ...vista, ...cambios, claveVista })
  const seleccion = patronesActivos ?? vista.patronesDestacados
  const posicionesDestacadas = patrones && unionPatronesCaged(patrones, seleccion)
  const gradosPresentes = new Set([...notas.values()].map(({ grado }) => grado))
  const enGrados = vista.modo === 'Grados'
  const accionGrafico = onQuitarAcorde ? {
    role: 'button',
    tabIndex: 0,
    'aria-label': posicionesDestacadas ? 'Quitar el resaltado de acorde' : 'Mostrar todas las notas de la escala',
    'aria-pressed': !acordeActivo,
    onClick: onQuitarAcorde,
    onKeyDown: evento => {
      if (['Enter', ' ', 'Escape'].includes(evento.key)) {
        evento.preventDefault()
        onQuitarAcorde()
      }
    },
  } : { role: 'region', tabIndex: 0, 'aria-label': etiqueta }

  function alternarPatron(numero) {
    if (onPatrones) onPatrones(alternar(seleccion, numero))
    else cambiarVista({ patronesDestacados: alternar(seleccion, numero) })
  }

  return (
    <div className={patrones ? 'escala-diagrama escala-diagrama-caged' : 'escala-diagrama'}>
      <div className="escala-grafico rounded-lg focus-visible:outline-2 focus-visible:outline-butter" {...accionGrafico}>
        <Diapason etiqueta={etiqueta} cantidadTrastes={cantidadTrastes} conPuntos obtenerMarcador={(cuerda, traste, nota) => {
          const marcador = notas.get(nota)
          if (!marcador) return capaReferencia?.(traste, nota) ?? null
          return {
            ...marcador,
            esAtenuada: marcador.esAtenuada || Boolean(posicionesDestacadas && !posicionesDestacadas.has(clavePosicion(cuerda, traste))),
            etiquetaIntervalo: enGrados ? marcador.intervalo : undefined,
            gradoDestacado: vista.gradosDestacados.includes(marcador.grado) ? marcador.grado : undefined,
          }
        }} />
      </div>
      <div className={`mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-borde pt-3${patrones ? ' escala-controles-caged' : ''}`}>
        {children(enGrados)}
        {patrones && <div role="group" aria-label="Patrones CAGED" className="escala-patrones flex items-center gap-1">
          {FORMAS_CAGED.map(({ numero, forma }) => {
            const nombre = `Patrón ${numero} · Forma ${forma}`
            return (
              <button key={numero} type="button" aria-pressed={seleccion.includes(numero)}
                aria-label={nombre} title={nombre}
                onClick={() => alternarPatron(numero)}
                className="boton-funcion boton-funcion-compacto escala-control w-11 rounded-lg text-xs">
                {numero}
              </button>
            )
          })}
        </div>}
        <div role="group" aria-label={etiquetaVisualizacion} className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1 max-[22rem]:gap-x-0.5">
          {['Notas', 'Grados'].map(modo => (
            <button key={modo} type="button" aria-pressed={vista.modo === modo}
              onClick={() => cambiarVista({ modo })}
              className="boton-funcion boton-funcion-compacto escala-control min-w-11 rounded-lg px-2.5 text-xs max-[22rem]:px-1.25">
              {modo}
            </button>
          ))}
          {gradosResaltables.map(grado => (
            <button key={grado} type="button" data-grado={grado} disabled={!gradosPresentes.has(grado)}
              aria-pressed={vista.gradosDestacados.includes(grado)}
              onClick={() => cambiarVista({ gradosDestacados: alternar(vista.gradosDestacados, grado) })}
              className="boton-funcion boton-funcion-compacto escala-control min-w-11 rounded-lg px-2.5 text-xs">
              {grado}ª
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
