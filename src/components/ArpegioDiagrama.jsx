import { useMemo } from 'react'
import GraficoDiapason from './GraficoDiapason'
import { cifradoArpegio, obtenerMarcadoresArpegio } from '../lib/arpegios'
import { patronesCagedArpegio } from '../lib/cagedArpegios'
import { crearCapaReferencia } from '../lib/referenciaArpegio'
import { CANTIDAD_TRASTES, TRASTES_DIAPASON_COMPLETO } from '../lib/escalas'

export default function ArpegioDiagrama({ arpegio, conPatrones = false, mostrarReferencia, patronesActivos, onPatrones }) {
  const { tonica, calidad, escalaReferencia } = arpegio
  const cantidadTrastes = conPatrones ? TRASTES_DIAPASON_COMPLETO : CANTIDAD_TRASTES
  const notas = useMemo(() => obtenerMarcadoresArpegio({ tonica, calidad }), [tonica, calidad])
  const patrones = useMemo(() => conPatrones ? patronesCagedArpegio({ tonica, calidad }, cantidadTrastes) : null,
    [conPatrones, tonica, calidad, cantidadTrastes])
  const capaReferencia = useMemo(() => mostrarReferencia
    ? crearCapaReferencia({ tonica, calidad, escalaReferencia }, notas, patronesActivos, cantidadTrastes)
    : undefined, [mostrarReferencia, tonica, calidad, escalaReferencia, notas, patronesActivos, cantidadTrastes])
  return (
    <GraficoDiapason claveVista={`${tonica}:${calidad}`} etiqueta={`Diapasón del arpegio ${cifradoArpegio(arpegio)}`}
      etiquetaVisualizacion="Visualización del arpegio" notas={notas} patrones={patrones} cantidadTrastes={cantidadTrastes}
      patronesActivos={patronesActivos} onPatrones={onPatrones} capaReferencia={capaReferencia}>
      {enGrados => (
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs uppercase tracking-wide text-butter-muted">Composición</p>
          <p className="text-sm" aria-live="polite">{[...notas.values()].map(marcador => enGrados ? marcador.intervalo : marcador.nota).join(' · ')}</p>
        </div>
      )}
    </GraficoDiapason>
  )
}
