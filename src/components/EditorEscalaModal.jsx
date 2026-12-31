import { useVistaEditor } from '../hooks/useVistasDiapasones'
import { esTrompeta } from '../lib/instrumentos/registro'
import Instrumento from './Instrumento'
import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { tr } from '../i18n/index.js'
import { X } from 'lucide-react'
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
    onGuardar(borrador, vistaEditor.vistaGrafico)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center velo-modal p-3 sm:p-6">
      <form
        onSubmit={enviar}
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-y-auto superficie-modal p-4 sm:max-h-[calc(100dvh-3rem)] sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg modal-titulo">{escala ? tr('Editar escala') : tr('Nueva escala')}</h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label={tr('Cerrar editor de escala')}
            className="rounded-lg p-2 text-butter-muted hover:bg-fondo hover:text-butter"
          >
            <X size={20} />
          </button>
        </div>

        <Instrumento datos={borrador} disabled={guardando} onChange={escala ? null : contexto => { vistaEditor.onVistaGrafico(null); setBorrador({ ...borrador, contexto }) }} />
        <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_2fr]">
          <SelectorTonica concierto={esTrompeta(borrador)} titulo={tr('Tónica')} tonica={borrador.tonica}
            onChange={tonica => setBorrador({ ...borrador, tonica })} />

          <SelectorTipoEscala tipo={borrador.tipo} onChange={tipo => setBorrador({ ...borrador, tipo })} />
        </div>

        <div className="rounded-lg border border-borde bg-fondo/40 p-3 sm:p-5">
          {!esTrompeta(borrador) && <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm text-butter">
              {tituloEscala(borrador)}
            </p>
          </div>}
          <EscalaDiagrama {...vistaEditor} escala={borrador} />
        </div>

        {errorGuardado && <p role="alert" className="mt-4 text-sm text-butter-muted">{errorGuardado}</p>}
        <AccionesEditorDiapason onCerrar={onCerrar} guardando={guardando} />
      </form>
    </div>
  )
}
