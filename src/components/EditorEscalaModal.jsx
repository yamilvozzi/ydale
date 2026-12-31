import { useVistaEditor } from '../hooks/useVistasDiapasones'
import { esTrompeta } from '../lib/instrumentos/registro'
import Instrumento from './Instrumento'
import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { tr } from '../i18n/index.js'
import DialogoPizarra from './DialogoPizarra'
import { useState } from 'react'
import EscalaDiagrama from './EscalaDiagrama'
import { crearEscala, normalizarEscala, tituloEscala } from '../lib/escalas'
import { AccionesEditorDiapason, SelectorTipoEscala, SelectorTonica } from './ControlesEditorDiapason'

export default function EditorEscalaModal({ escala, onCerrar, onGuardar, guardando = false, errorGuardado = '' }) {
  const contexto = useInstrumentoNuevo()
  const vistaEditor = useVistaEditor(escala)
  const [borrador, setBorrador] = useState(() =>
    normalizarEscala(escala ?? { ...crearEscala(), contexto: contexto() })
  )

  function enviar(e) {
    e.preventDefault()
    if (!guardando) onGuardar(borrador, vistaEditor.vistaGrafico)
  }

  return (
    <DialogoPizarra titulo={escala ? tr('Editar escala') : tr('Nueva escala')}
      onCerrar={onCerrar} ocupado={guardando} ancho="max-w-6xl sm:w-[calc(100%-3rem)] sm:max-h-[calc(100dvh-3rem)]">
      <form onSubmit={enviar}>
        <fieldset disabled={guardando} className="min-w-0">
          <Instrumento datos={borrador} disabled={guardando} onChange={escala ? null : contexto => { vistaEditor.onVistaGrafico(null); setBorrador({ ...borrador, contexto }) }} />
          <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_2fr]">
            <SelectorTonica concierto={esTrompeta(borrador)} titulo={tr('Tónica')} tonica={borrador.tonica}
              onChange={tonica => setBorrador({ ...borrador, tonica })} />

            <SelectorTipoEscala tipo={borrador.tipo} onChange={tipo => setBorrador({ ...borrador, tipo })} />
          </div>

          <div className="rounded-lg border border-borde bg-fondo/40 p-3 sm:p-5">
            {!esTrompeta(borrador) && <h3 className="tarjeta-nombre mb-3 text-center">{tituloEscala(borrador)}</h3>}
            <EscalaDiagrama {...vistaEditor} escala={borrador} />
          </div>

          {errorGuardado && <p role="alert" className="mt-4 text-sm text-butter-muted">{errorGuardado}</p>}
          <AccionesEditorDiapason onCerrar={onCerrar} guardando={guardando} />
        </fieldset>
      </form>
    </DialogoPizarra>
  )
}
