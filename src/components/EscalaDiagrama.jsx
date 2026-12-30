import TrompetaDiagrama from './TrompetaDiagrama'
import { esTrompeta } from '../lib/instrumentos/registro'
import { representacionDe } from '../lib/instrumentos/representacion'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import GraficoDiapason from './GraficoDiapason'
import { X } from 'lucide-react'
import { useMemo, useState } from 'react'
import SelectorAcordeEscala from './SelectorAcordeEscala'
import { obtenerMarcadoresEscalaConAcorde } from '../lib/resaltadoEscala'
import { nombreAcordeResaltado } from '../lib/vistaGraficoDiapason'

const resaltadoVacio = { acordes: [], seleccionado: null }

export default function EscalaDiagrama(props) {
  const original = props.escala
  if (esTrompeta(original)) {
    const datos = { ...original, tonica: props.tonicaVisible ?? original.tonica }
    return <TrompetaDiagrama {...props} original={original} datos={datos} />
  }
  return <DiagramaCuerdas {...props} />
}

function DiagramaCuerdas({
  escala, onResaltado, conPatrones = false, tonicaVisible = escala.tonica, vistaGrafico, onVistaGrafico,
}) {
  const { tonica, tipo } = escala
  const [resaltadoLocal, setResaltadoLocal] = useState(resaltadoVacio)
  const { acordes, seleccionado } = onResaltado ? escala.resaltado ?? resaltadoVacio : resaltadoLocal
  const cambiarResaltado = onResaltado ?? setResaltadoLocal
  const setSeleccionado = id => cambiarResaltado({ acordes, seleccionado: id })
  // Cada chip recuerda la tónica al incorporarse. Acompaña la transposición
  // global sin escribir acordes independientes ni alterar la escala guardada.
  const visibles = acordes.map(acorde => ({ ...acorde, nombre: nombreAcordeResaltado(acorde, tonica) }))
  const nombreSeleccionado = visibles.find(acorde => acorde.id === seleccionado)?.nombre
  const notas = useMemo(
    () => obtenerMarcadoresEscalaConAcorde(tonicaVisible, tipo, nombreSeleccionado),
    [tonicaVisible, tipo, nombreSeleccionado],
  )
  const adaptador = representacionDe(escala)
  const cantidadTrastes = conPatrones ? adaptador.diapason.completos : adaptador.diapason.trastes
  const patrones = useMemo(() => conPatrones ? adaptador.patronesEscala(tonica, tipo, cantidadTrastes) : null,
    [adaptador, conPatrones, tonica, tipo, cantidadTrastes])

  function agregar(nombre) {
    if (visibles.some(acorde => acorde.nombre === nombre)) return
    return cambiarResaltado({ acordes: [...acordes, { id: globalThis.crypto.randomUUID(), nombre, tonica }], seleccionado })
  }

  return (
    <GraficoDiapason adaptador={adaptador} claveVista={`${tonica}:${tipo}`} etiqueta={tr('Diapasón de la escala {{v0}} {{v1}}', { v0: cifrado(tonicaVisible), v1: tr(tipo) })}
      etiquetaVisualizacion={tr('Visualización de la escala')} notas={notas} patrones={patrones} cantidadTrastes={cantidadTrastes}
      vistaGrafico={vistaGrafico} onVistaGrafico={onVistaGrafico}
      acordeActivo={nombreSeleccionado} onQuitarAcorde={() => setSeleccionado(null)}>
      {() => (
        <div role="group" aria-label={tr('Acordes de la escala')} className="flex min-w-0 flex-[1_1_15rem] items-center gap-2">
          <SelectorAcordeEscala onAgregar={agregar} />
          {visibles.length > 0 && <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-0.5 [scrollbar-width:thin]">
            {visibles.map(acorde => <span key={acorde.id} className={`inline-flex shrink-0 items-center rounded-lg border ${seleccionado === acorde.id ? 'border-butter bg-teal text-butter' : 'border-borde bg-fondo text-butter-muted'}`}>
              <button type="button" aria-pressed={seleccionado === acorde.id} onClick={() => setSeleccionado(acorde.id)} className="min-h-11 rounded-l-lg px-3 text-sm hover:text-butter focus-visible:outline-2 focus-visible:outline-butter">{cifrado(acorde.nombre)}</button>
              <button type="button" aria-label={tr('Quitar {{v0}} de la escala', { v0: cifrado(acorde.nombre) })} onClick={() => {
                cambiarResaltado({ acordes: acordes.filter(actual => actual.id !== acorde.id), seleccionado: seleccionado === acorde.id ? null : seleccionado })
              }} className="flex min-h-11 min-w-8 items-center justify-center rounded-r-lg hover:text-butter focus-visible:outline-2 focus-visible:outline-butter"><X size={12} /></button>
            </span>)}
          </div>}
        </div>
      )}
    </GraficoDiapason>
  )
}
