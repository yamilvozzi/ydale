import TrompetaDiagrama from './TrompetaDiagrama'
import { esTrompeta } from '../lib/instrumentos/registro'
import { representacionDe } from '../lib/instrumentos/representacion'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { useMemo } from 'react'
import { Circle } from 'lucide-react'
import GraficoDiapason from './GraficoDiapason'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { cifradoArpegio, obtenerMarcadoresArpegio } from '../lib/arpegios'
import { crearCapaReferencia, nombreEscalaReferencia } from '../lib/referenciaArpegio'

export default function ArpegioDiagrama(props) {
  const original = props.arpegio
  if (esTrompeta(original)) {
    const datos = props.arpegioVisible ?? original
    return <TrompetaDiagrama {...props} original={original} datos={datos} />
  }
  return <DiagramaCuerdas {...props} />
}

function DiagramaCuerdas({
  arpegio, arpegioVisible = arpegio, conPatrones = false, mostrarReferencia, onAlternarReferencia,
  patronesActivos, onPatrones, vistaGrafico, onVistaGrafico,
}) {
  const { preferencias } = usePreferenciasDigitaciones()
  const { tonica, calidad } = arpegio
  const { tonica: tonicaVisible, escalaReferencia } = arpegioVisible
  const mostrarSelector = escalaReferencia && onAlternarReferencia
  const adaptador = representacionDe(arpegio)
  const cantidadTrastes = conPatrones ? adaptador.diapason.completos : adaptador.diapason.trastes
  const notas = useMemo(() => obtenerMarcadoresArpegio({ tonica: tonicaVisible, calidad }), [tonicaVisible, calidad])
  const patrones = useMemo(() => conPatrones ? adaptador.patronesArpegio({ tonica, calidad }, cantidadTrastes, preferencias) : null,
    [adaptador, conPatrones, tonica, calidad, cantidadTrastes, preferencias])
  const capaReferencia = useMemo(() => mostrarReferencia
    ? crearCapaReferencia({ tonica, calidad, escalaReferencia, contexto: arpegio.contexto }, notas, patronesActivos, cantidadTrastes, preferencias)
    : undefined, [arpegio.contexto, mostrarReferencia, tonica, calidad, escalaReferencia, notas, patronesActivos, cantidadTrastes, preferencias])
  return (
    <GraficoDiapason adaptador={adaptador} claveVista={`${tonica}:${calidad}`} etiqueta={tr('Diapasón del arpegio {{v0}}', { v0: cifradoArpegio(arpegioVisible) })}
      etiquetaVisualizacion={tr('Visualización del arpegio')} notas={notas} patrones={patrones} cantidadTrastes={cantidadTrastes}
      patronesActivos={patronesActivos} onPatrones={onPatrones} vistaGrafico={vistaGrafico} onVistaGrafico={onVistaGrafico}
      capaReferencia={capaReferencia}>
      {enGrados => (
        <div className={mostrarSelector ? 'arpegio-composicion-con-referencia' : 'min-w-0'}>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs uppercase tracking-wide text-butter-muted">{tr('Composición')}</p>
            <p className="text-sm" aria-live="polite">{[...notas.values()].map(marcador => enGrados ? marcador.intervalo : cifrado(marcador.nota)).join(' · ')}</p>
          </div>
          {mostrarSelector && (
            <button type="button" aria-pressed={mostrarReferencia} title={tr('Escala de referencia')} onClick={onAlternarReferencia}
              className="boton-funcion boton-funcion-compacto escala-control shrink-0 rounded-lg px-2.5 text-xs">
              <span className="flex items-center gap-1.5">
                <Circle size={10} aria-hidden="true" className="shrink-0 text-butter-muted" />
                {nombreEscalaReferencia(escalaReferencia)}
              </span>
            </button>
          )}
        </div>
      )}
    </GraficoDiapason>
  )
}
