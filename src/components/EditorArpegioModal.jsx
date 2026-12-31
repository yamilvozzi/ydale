import { useVistaEditor } from '../hooks/useVistasDiapasones'
import { esTrompeta } from '../lib/instrumentos/registro'
import Instrumento from './Instrumento'
import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { tr } from '../i18n/index.js'
import { Pencil } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import ArpegioDiagrama from './ArpegioDiagrama'
import DialogoPizarra from './DialogoPizarra'
import EditorDigitacionesArpegio from './EditorDigitacionesArpegio'
import { AccionesEditorDiapason, SelectorTipoEscala, SelectorTonica } from './ControlesEditorDiapason'
import { cifradoArpegio, normalizarArpegio, SEPTIMAS_ARPEGIO, TRIADAS_ARPEGIO } from '../lib/arpegios'
import { crearEscala } from '../lib/escalas'

const grupos = [
  { nombre: 'Tríadas', opciones: TRIADAS_ARPEGIO, columnas: 'grid-cols-4' },
  { nombre: 'Acordes de séptima', opciones: SEPTIMAS_ARPEGIO, columnas: 'grid-cols-3 min-[430px]:grid-cols-5' },
]

export default function EditorArpegioModal({ arpegio, onCerrar, onGuardar, errorGuardado, guardando = false }) {
  const contexto = useInstrumentoNuevo()
  const vistaEditor = useVistaEditor(arpegio)
  const [borrador, setBorrador] = useState(() => normalizarArpegio(arpegio?.id ? arpegio : { ...arpegio, contexto: contexto() }))
  const [referenciaActiva, setReferenciaActiva] = useState(() => Boolean(borrador.escalaReferencia))
  const [escala, setEscala] = useState(() => borrador.escalaReferencia ?? crearEscala())
  const [personalizando, setPersonalizando] = useState(false)
  const salida = useRef(null)
  const acceso = useRef(null)
  const visitado = useRef(false)
  const controlesReferencia = useId()
  const otraCalidad = esTrompeta(borrador) && !grupos.some(g => g.opciones.some(o => o.calidad === borrador.calidad))
  const vistaPrevia = { ...borrador, escalaReferencia: referenciaActiva ? escala : null }
  useLayoutEffect(() => {
    if (personalizando) {
      visitado.current = true
      const dialogo = acceso.current.closest('dialog')
      dialogo.scrollTop = 0
      dialogo.querySelector('[data-patron-editor] button')?.focus({ preventScroll: true })
    } else if (visitado.current) acceso.current.focus()
  }, [personalizando])

  return (
    <DialogoPizarra titulo={personalizando ? tr('Personalizar digitaciones') : tr('Arpegio')}
      onCerrar={personalizando ? () => salida.current?.pedirSalida() : onCerrar}
      ocupado={guardando} ancho="max-w-6xl sm:w-[calc(100%-3rem)] sm:max-h-[calc(100dvh-3rem)]">
      {personalizando && <EditorDigitacionesArpegio arpegio={borrador}
        tipo={tr([...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO].find(opcion => opcion.calidad === borrador.calidad).etiqueta)}
        salida={salida} onSalir={() => setPersonalizando(false)} />}
      <form hidden={personalizando} onSubmit={evento => { evento.preventDefault(); if (!guardando) onGuardar(vistaPrevia, vistaEditor.vistaGrafico) }}>
        <fieldset disabled={guardando} className="min-w-0">
          <Instrumento datos={borrador} onChange={arpegio?.id ? null : contexto => { vistaEditor.onVistaGrafico(null); setBorrador(normalizarArpegio({ ...borrador, contexto })) }} />
          <div className="mb-4 grid gap-3 sm:mb-5 sm:gap-5 lg:grid-cols-[1fr_2fr]">
            <SelectorTonica concierto={esTrompeta(borrador)} titulo={tr('Fundamental')} tonica={borrador.tonica}
              onChange={tonica => setBorrador(actual => ({ ...actual, tonica }))} />
            <div role="group" aria-label={tr('Tipo de acorde')} className="grid min-w-0 gap-2">
              {otraCalidad && <p className="text-sm text-butter">{cifradoArpegio(borrador)}</p>}
              {grupos.map(({ nombre, opciones, columnas }) => (
                <fieldset key={nombre} className="min-w-0">
                  <legend className="mb-1 text-xs uppercase tracking-wide text-butter-muted">{tr(nombre)}</legend>
                  <div className={`grid gap-1 sm:gap-2 ${columnas}`}>
                    {opciones.map(({ calidad, etiqueta }) => {
                      const seleccionada = borrador.calidad === calidad
                      const cifrado = cifradoArpegio({ tonica: borrador.tonica, calidad })
                      return (
                        <button key={calidad} type="button" aria-pressed={seleccionada} aria-label={`${cifrado} · ${tr(etiqueta)}`}
                          onClick={() => setBorrador(actual => ({ ...actual, calidad }))}
                          className={`min-h-11 rounded-lg border px-0.5 py-2 text-xs transition-colors sm:px-2 sm:text-sm ${
                            seleccionada
                              ? 'border-teal bg-teal text-butter'
                              : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'
                          }`}>
                          {cifrado}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>
          <div className="mb-2">
            <button type="button" role="switch" aria-checked={referenciaActiva}
              aria-controls={referenciaActiva ? controlesReferencia : undefined}
              onClick={() => setReferenciaActiva(actual => !actual)}
              className="boton-funcion boton-funcion-compacto escala-control rounded-lg px-2.5 text-xs uppercase tracking-wide">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={`flex h-3.5 w-6 shrink-0 items-center rounded-full px-0.5 ${referenciaActiva ? 'bg-teal' : 'bg-borde'}`}>
                  <span className={`h-2.5 w-2.5 rounded-full ${referenciaActiva ? 'translate-x-2.5 bg-butter' : 'bg-butter-muted'}`} />
                </span>
                {tr('Escala de referencia')}
              </span>
            </button>
            {referenciaActiva && (
              <div id={controlesReferencia} className="my-3 grid gap-3 sm:gap-5 lg:grid-cols-[1fr_2fr]">
                <SelectorTonica concierto={esTrompeta(borrador)} titulo={tr('Tónica')} tonica={escala.tonica} enfocar={false}
                  onChange={tonica => setEscala(actual => ({ ...actual, tonica }))} />
                <SelectorTipoEscala tipo={escala.tipo} onChange={tipo => setEscala(actual => ({ ...actual, tipo }))} />
              </div>
            )}
          </div>
          <div className="arpegio-vista-previa rounded-lg border border-borde bg-fondo/40 p-3 sm:p-5">
            <ArpegioDiagrama {...vistaEditor} arpegio={vistaPrevia} mostrarReferencia={referenciaActiva} />
          </div>
          {!esTrompeta(borrador) && <button ref={acceso} type="button" onClick={() => setPersonalizando(true)}
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-butter-muted hover:text-butter focus-visible:outline-2 focus-visible:outline-butter">
            <Pencil size={14} aria-hidden="true" /> {tr('Personalizar digitaciones')}
          </button>}
          {errorGuardado && <p role="alert" className="mt-4 text-sm text-butter-muted">{errorGuardado}</p>}
          <AccionesEditorDiapason onCerrar={onCerrar} guardando={guardando} />
        </fieldset>
      </form>
    </DialogoPizarra>
  )
}
