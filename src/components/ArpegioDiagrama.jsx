import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { useMemo } from 'react'
import { Circle } from 'lucide-react'
import GraficoDiapason from './GraficoDiapason'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { cifradoArpegio, obtenerMarcadoresArpegio } from '../lib/arpegios'
import { patronesCagedArpegio } from '../lib/cagedArpegios'
import { crearCapaReferencia, nombreEscalaReferencia } from '../lib/referenciaArpegio'
import { CANTIDAD_TRASTES, TRASTES_DIAPASON_COMPLETO } from '../lib/escalas'

export default function ArpegioDiagrama({
  arpegio, arpegioVisible = arpegio, conPatrones = false, mostrarReferencia, onAlternarReferencia,
  patronesActivos, onPatrones, vistaGrafico, onVistaGrafico,
}) {
  const { preferencias } = usePreferenciasDigitaciones()
  const { tonica, calidad } = arpegio
  const { tonica: tonicaVisible, escalaReferencia } = arpegioVisible
  const mostrarSelector = escalaReferencia && onAlternarReferencia
  const cantidadTrastes = conPatrones ? TRASTES_DIAPASON_COMPLETO : CANTIDAD_TRASTES
  const notas = useMemo(() => obtenerMarcadoresArpegio({ tonica: tonicaVisible, calidad }), [tonicaVisible, calidad])
  const patrones = useMemo(() => conPatrones ? patronesCagedArpegio({ tonica, calidad }, cantidadTrastes, preferencias) : null,
    [conPatrones, tonica, calidad, cantidadTrastes, preferencias])
  const capaReferencia = useMemo(() => mostrarReferencia
    ? crearCapaReferencia({ tonica, calidad, escalaReferencia }, notas, patronesActivos, cantidadTrastes, preferencias)
    : undefined, [mostrarReferencia, tonica, calidad, escalaReferencia, notas, patronesActivos, cantidadTrastes, preferencias])
  return (
    <GraficoDiapason claveVista={`${tonica}:${calidad}`} etiqueta={tr('Diapasón del arpegio {{v0}}', { v0: cifradoArpegio(arpegioVisible) })}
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
