import { tr } from '../i18n/index.js'
import { ArrowDown, ArrowUp, Check, ChevronRight, ClipboardPaste, Copy, Music2, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { bloquesDesdeLetra, crearBloque, nombreBloque, normalizarEstructura, separarParrafos, TIPOS_BLOQUE } from '../lib/estructura'
import { actualizarLetraConAnclas, asignarAcorde } from '../lib/anclasEstructura'
import { copiarAcordesDesde, duplicarBloque, moverAcordeEnLinea } from '../lib/herramientasEstructura'
import LetraConAcordes from './LetraConAcordes'

const campo = 'min-h-11 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-sm text-butter placeholder:text-butter-muted focus:border-teal focus:outline-none disabled:opacity-50'
const etiqueta = 'flex min-w-0 flex-col gap-1 text-xs text-butter-muted'
const acento = {
  intro: 'border-s-[#a9cfc7]', verso: 'border-s-[#9fc7e6]', pre_estribillo: 'border-s-[#cfb9e9]',
  estribillo: 'border-s-[#b7d9a8]', riff: 'border-s-[#f1ba92]', puente: 'border-s-[#e8b8c8]',
  solo: 'border-s-[#e9d98e]', outro: 'border-s-[#aeb8d6]', otro: 'border-s-[#c6bdad]',
}

function CabeceraBloque({ bloque, indice, ultimo, plegado, idPanel, onAlternar, onMover, onQuitar }) {
  const tipo = TIPOS_BLOQUE.find(opcion => opcion.valor === bloque.tipo)?.etiqueta
  return <header className={`flex items-center justify-between gap-1 rounded-t-lg px-2 py-1 sm:px-3${plegado ? '' : ' border-b border-borde'}`}>
    <h3 className="min-w-0 flex-1 font-semibold text-butter">
      <button type="button" aria-expanded={!plegado} aria-controls={idPanel} onClick={onAlternar}
        className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start hover:bg-borde focus-visible:outline-2 focus-visible:outline-butter-muted">
        <ChevronRight size={17} aria-hidden="true" className={`shrink-0 text-butter-muted${plegado ? '' : ' rotate-90'}`} />
        <span className="min-w-0">
          <span className="block wrap-anywhere"><span className="mr-2 text-xs tabular-nums text-butter-muted">{indice + 1}.</span>{nombreBloque(bloque)}</span>
          {plegado && <span className="flex flex-wrap items-center gap-x-2 text-xs font-normal text-butter-muted">
            {bloque.nombre && bloque.nombre.trim().toUpperCase() !== tipo && <span>{tr(tipo)}</span>}
            <span aria-label={tr('Repeticiones: {{v0}}', { v0: bloque.repeticiones || tr('sin indicar') })} className="tabular-nums">×{bloque.repeticiones || '—'}</span>
          </span>}
        </span>
      </button>
    </h3>
    {!plegado && <div className="flex shrink-0 gap-1">
      <button type="button" disabled={indice === 0} onClick={() => onMover(-1)} aria-label={tr('Subir bloque {{v0}}', { v0: indice + 1 })} className="accion-icono rounded-lg text-butter-muted hover:bg-superficie disabled:opacity-30"><ArrowUp /></button>
      <button type="button" disabled={ultimo} onClick={() => onMover(1)} aria-label={tr('Bajar bloque {{v0}}', { v0: indice + 1 })} className="accion-icono rounded-lg text-butter-muted hover:bg-superficie disabled:opacity-30"><ArrowDown /></button>
      <button type="button" onClick={onQuitar} aria-label={tr('Quitar bloque {{v0}}', { v0: indice + 1 })} className="accion-icono rounded-lg text-butter-muted hover:bg-superficie hover:text-butter"><Trash2 /></button>
    </div>}
  </header>
}

export default function EditorEstructuraModal({ estructura, letraTema = '', referencia = '', acordes = [], onCerrar, onGuardar, guardando = false, error = '' }) {
  const [borrador, setBorrador] = useState(() => normalizarEstructura(estructura))
  const [letraCompleta, setLetraCompleta] = useState(letraTema)
  const [importadorAbierto, setImportadorAbierto] = useState(!estructura.bloques.length)
  const [plegados, setPlegados] = useState(() => new Set())
  const [copiarEn, setCopiarEn] = useState(null)
  const [selectorEn, setSelectorEn] = useState(null)
  const dialogo = useRef(null)
  const entrada = useRef(null)
  const cerrar = useRef(null)
  const enviando = useRef(false)
  const bloqueParaEnfocar = useRef(null)
  const empezarPorLetra = useRef(!estructura.bloques.length)
  const seleccionesTexto = useRef(new Map())
  const id = useId()
  const parrafos = separarParrafos(letraCompleta).length

  useEffect(() => {
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    const modal = dialogo.current
    // beforeinput nativo también captura borrados desde teclados táctiles.
    function antesDeEditar(evento) {
      const campo = evento.target
      if (campo.dataset.letraBloque) seleccionesTexto.current.set(campo.dataset.letraBloque, { texto: campo.value, inicio: campo.selectionStart, fin: campo.selectionEnd })
    }
    modal.addEventListener('beforeinput', antesDeEditar)
    document.body.style.overflow = 'hidden'
    modal.showModal()
    if (empezarPorLetra.current) entrada.current?.focus()
    else cerrar.current.focus()
    return () => {
      modal.close()
      modal.removeEventListener('beforeinput', antesDeEditar)
      document.body.style.overflow = overflow
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])

  function editarBloque(id, cambios) {
    setBorrador(actual => ({ ...actual, bloques: actual.bloques.map(bloque => bloque.id === id ? { ...bloque, ...cambios } : bloque) }))
  }

  function capturarSeleccion(id, evento) {
    const entrada = evento.currentTarget
    seleccionesTexto.current.set(id, { texto: entrada.value, inicio: entrada.selectionStart, fin: entrada.selectionEnd })
  }

  function editarLetra(id, evento) {
    const entrada = evento.currentTarget
    const letra = entrada.value
    const seleccion = seleccionesTexto.current.get(id)
    const inputType = evento.nativeEvent.inputType
    setBorrador(actual => ({ ...actual, bloques: actual.bloques.map(bloque => bloque.id === id ? actualizarLetraConAnclas(bloque, letra, seleccion, inputType) : bloque) }))
    capturarSeleccion(id, evento)
  }

  function separarLetra(letra) {
    const bloques = bloquesDesdeLetra(letra)
    bloqueParaEnfocar.current = bloques[0]?.id
    setBorrador({ version: 1, bloques })
    setPlegados(new Set())
    setCopiarEn(null)
    setSelectorEn(null)
    setImportadorAbierto(false)
  }

  function alPegar(evento) {
    if (borrador.bloques.length) return
    const pegada = evento.clipboardData.getData('text/plain')
    if (!pegada.trim()) return
    evento.preventDefault()
    setLetraCompleta(pegada)
    separarLetra(pegada)
  }

  function agregarBloque() {
    const nuevo = crearBloque()
    setBorrador(actual => ({ ...actual, bloques: [...actual.bloques, nuevo] }))
    bloqueParaEnfocar.current = nuevo.id
  }

  function duplicar(id) {
    const copia = duplicarBloque(borrador.bloques.find(bloque => bloque.id === id))
    bloqueParaEnfocar.current = copia.id
    setBorrador(actual => {
      const bloques = [...actual.bloques]
      bloques.splice(bloques.findIndex(bloque => bloque.id === id) + 1, 0, copia)
      return { ...actual, bloques }
    })
    setCopiarEn(null)
  }

  function copiar(destinoId, origenId) {
    if (!origenId) return
    setBorrador(actual => {
      const origen = actual.bloques.find(bloque => bloque.id === origenId)
      if (!origen || origenId === destinoId) return actual
      return { ...actual, bloques: actual.bloques.map(bloque => bloque.id === destinoId ? copiarAcordesDesde(bloque, origen) : bloque) }
    })
    setCopiarEn(null)
  }

  useEffect(() => {
    if (!bloqueParaEnfocar.current) return
    dialogo.current.querySelector(`[data-bloque="${bloqueParaEnfocar.current}"] select`)?.focus()
    bloqueParaEnfocar.current = null
  }, [borrador.bloques])

  function moverBloque(indice, paso) {
    setBorrador(actual => {
      const bloques = [...actual.bloques]
      const [bloque] = bloques.splice(indice, 1)
      bloques.splice(indice + paso, 0, bloque)
      return { ...actual, bloques }
    })
  }

  function alternarPlegado(id) {
    setPlegados(actual => {
      const siguiente = new Set(actual)
      if (!siguiente.delete(id)) siguiente.add(id)
      return siguiente
    })
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (guardando || enviando.current) return
    enviando.current = true
    try { await onGuardar(borrador) } finally { enviando.current = false }
  }

  return (
    <dialog ref={dialogo} aria-labelledby={`${id}-titulo`} aria-busy={guardando}
      onCancel={evento => {
        evento.preventDefault()
        if (guardando || enviando.current) return
        const visible = '[data-panel-bloque]:not([hidden]) [data-cerrar-selector-acordes]'
        const selector = document.activeElement?.closest('[data-bloque]')?.querySelector(visible)
          ?? dialogo.current.querySelector(visible)
        if (selector) selector.click()
        else if (copiarEn && !plegados.has(copiarEn)) setCopiarEn(null)
        else onCerrar()
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden superficie-modal p-0 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)]"
    >
      <form onSubmit={enviar} onInvalid={evento => {
        const panel = evento.target.closest('[data-panel-bloque][hidden]')
        // Revelar el campo antes de que el navegador intente enfocarlo.
        if (panel) flushSync(() => alternarPlegado(panel.dataset.panelBloque))
      }} className="flex max-h-[calc(100dvh-1.5rem-2px)] flex-col sm:max-h-[calc(100dvh-3rem-2px)]">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-borde px-4 py-3 sm:px-6">
          <div><h2 id={`${id}-titulo`} className="text-lg modal-titulo">{tr('Editar estructura')}</h2>{referencia && <p className="mt-1 text-sm text-butter-muted">{referencia}</p>}</div>
          <button ref={cerrar} type="button" disabled={guardando} onClick={onCerrar} aria-label={tr('Cerrar editor de estructura')} className="accion-icono rounded-lg text-butter-muted hover:bg-fondo hover:text-butter disabled:opacity-40"><X size={20} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <fieldset disabled={guardando} className="min-w-0">
            <button type="button" aria-expanded={importadorAbierto} aria-controls={`${id}-importar`} onClick={() => setImportadorAbierto(abierto => !abierto)}
              className="boton-secundario mb-3 inline-flex min-h-11 items-center gap-2 px-3 text-xs"><ClipboardPaste size={16} aria-hidden="true" /> {tr('Pegar letra completa')}</button>
            {importadorAbierto && <section id={`${id}-importar`} className="mb-5 rounded-lg border border-borde bg-fondo/40 p-3 sm:p-4">
              <label className={etiqueta}>{tr('Letra completa')}
                <textarea ref={entrada} value={letraCompleta} onPaste={alPegar} onChange={evento => setLetraCompleta(evento.target.value)} rows={6} placeholder={tr('Pegá la letra con una línea en blanco entre secciones. Cada sección será un bloque.')} className={`${campo} mt-1 min-h-36 resize-y leading-relaxed`} />
              </label>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-butter-muted">{parrafos} {parrafos === 1 ? 'bloque' : 'bloques'}{borrador.bloques.length > 0 ? tr(' · Reemplaza los bloques del borrador.') : ''}</p>
                <button type="button" disabled={!parrafos} onClick={() => separarLetra(letraCompleta)} className="min-h-11 rounded-lg bg-teal px-3 text-xs text-butter hover:bg-green disabled:opacity-40">{tr('SEPARAR EN BLOQUES')}</button>
              </div>
            </section>}
            {!borrador.bloques.length && <p className="mb-4 text-sm text-butter-muted">{tr('Pegá la letra o agregá un bloque.')}</p>}
            {borrador.bloques.length > 0 && <p className="mb-3 text-xs text-butter-muted">{tr('Tocá una letra para insertar un acorde. Arrastrá el acorde para ajustarlo en la misma línea.')}</p>}
            <ol className="space-y-4" aria-label={tr('Bloques de la estructura')}>
              {borrador.bloques.map((bloque, indice) => <li key={bloque.id} data-bloque={bloque.id}
                className={`tarjeta-estructura rounded-lg border border-borde border-s-4 ${acento[bloque.tipo]}`}>
                <CabeceraBloque bloque={bloque} indice={indice} ultimo={indice === borrador.bloques.length - 1}
                  plegado={plegados.has(bloque.id)} idPanel={`${id}-panel-${bloque.id}`} onAlternar={() => alternarPlegado(bloque.id)}
                  onMover={paso => moverBloque(indice, paso)}
                  onQuitar={() => {
                    setBorrador(actual => ({ ...actual, bloques: actual.bloques.filter(actual => actual.id !== bloque.id) }))
                    if (copiarEn === bloque.id) setCopiarEn(null)
                  }} />
                <div id={`${id}-panel-${bloque.id}`} data-panel-bloque={bloque.id} hidden={plegados.has(bloque.id)} className="p-3 sm:p-4">
                  <div className="mb-3 grid grid-cols-[minmax(0,1fr)_5rem] gap-3 sm:grid-cols-[10rem_minmax(0,1fr)_6rem]">
                    <label className={etiqueta}>{tr('Tipo')}
                      <select value={bloque.tipo} onChange={evento => editarBloque(bloque.id, { tipo: evento.target.value })} className={campo}>{TIPOS_BLOQUE.map(tipo => <option key={tipo.valor} value={tipo.valor}>{tr(tipo.etiqueta)}</option>)}</select>
                    </label>
                    <label className={`${etiqueta} order-3 col-span-2 sm:order-none sm:col-span-1`}>{tr('Nombre (opcional)')}
                      <input value={bloque.nombre} onChange={evento => editarBloque(bloque.id, { nombre: evento.target.value })} maxLength={80} placeholder={tr('Ej.: VERSO 1')} className={campo} />
                    </label>
                    <label className={etiqueta}>{tr('Repeticiones')}
                      <div className="relative"><span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm">×</span><input type="number" min={1} step={1} required value={bloque.repeticiones} onChange={evento => editarBloque(bloque.id, { repeticiones: evento.target.value })} className={`${campo} pl-7 pr-1`} /></div>
                    </label>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <label className={etiqueta}>{tr('Letra del bloque')}
                      <textarea data-letra-bloque={bloque.id} value={bloque.letra} onSelect={evento => capturarSeleccion(bloque.id, evento)} onBeforeInput={evento => capturarSeleccion(bloque.id, evento)} onKeyDown={evento => capturarSeleccion(bloque.id, evento)} onChange={evento => editarLetra(bloque.id, evento)} rows={Math.min(8, Math.max(3, bloque.letra.split('\n').length))} placeholder={tr('Letra o indicación instrumental')} className={`${campo} resize-y leading-relaxed`} />
                    </label>
                    <label className={etiqueta}>{tr('Indicaciones (opcional)')}
                      <textarea value={bloque.nota} onChange={evento => editarBloque(bloque.id, { nota: evento.target.value })} maxLength={180} rows={3} placeholder={tr('Ej.: Entra batería en la segunda vuelta')} className={`${campo} resize-y leading-relaxed`} />
                    </label>
                  </div>
                  <div className="mt-3 rounded-lg bg-superficie px-2 py-2 sm:px-3">
                    <p className="text-xs text-butter-muted">{tr('Acordes sobre la letra')}</p>
                    <LetraConAcordes letra={bloque.letra} anclas={bloque.anclas} acordes={acordes} editable disabled={guardando}
                      selectorActivo={selectorEn === bloque.id} onAbrirSelector={() => setSelectorEn(bloque.id)}
                      onAsignar={(posicion, nombre, anclaId) => setBorrador(actual => ({ ...actual, bloques: actual.bloques.map(actual => actual.id === bloque.id ? asignarAcorde(actual, posicion, nombre, anclaId) : actual) }))}
                      onEliminar={id => editarBloque(bloque.id, { anclas: (bloque.anclas ?? []).filter(ancla => ancla.id !== id) })}
                      onMover={(anclaId, posicion) => setBorrador(actual => ({ ...actual, bloques: actual.bloques.map(actual => actual.id === bloque.id ? moverAcordeEnLinea(actual, anclaId, posicion) : actual) }))}
                    />
                  </div>
                  <div className="my-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => duplicar(bloque.id)} className="boton-secundario inline-flex min-h-11 items-center gap-2 px-3 text-xs"><Copy size={14} aria-hidden="true" /> {tr('Duplicar bloque')}</button>
                    <button type="button" aria-expanded={copiarEn === bloque.id} aria-controls={`${id}-copiar-${bloque.id}`}
                      disabled={!borrador.bloques.some(otro => otro.id !== bloque.id && otro.anclas?.length)}
                      onClick={() => setCopiarEn(actual => actual === bloque.id ? null : bloque.id)}
                      className="boton-secundario inline-flex min-h-11 items-center gap-2 px-3 text-xs"
                    ><Music2 size={14} aria-hidden="true" /> {tr('Copiar acordes…')}</button>
                  </div>
                  {copiarEn === bloque.id && <div id={`${id}-copiar-${bloque.id}`} className="rounded-lg border border-borde bg-superficie p-3">
                    <label className={etiqueta}>{tr('Bloque de origen')}
                      <select value="" onChange={evento => copiar(bloque.id, evento.target.value)} className={campo}>
                        <option value="">{tr('Elegir bloque')}</option>
                        {borrador.bloques.map((otro, indice) => otro.id !== bloque.id && otro.anclas?.length ? <option key={otro.id} value={otro.id}>{indice + 1}. {nombreBloque(otro)}</option> : null)}
                      </select>
                    </label>
                    <p className="mt-2 text-xs text-butter-muted">{tr('Reemplaza los acordes de este bloque. Después podés ajustar sus posiciones.')}</p>
                  </div>}
                </div>
              </li>)}
            </ol>
            <button type="button" onClick={agregarBloque} className="boton-secundario mt-4 inline-flex min-h-11 items-center gap-2 px-3 text-sm"><Plus size={16} aria-hidden="true" /> {tr('Agregar bloque')}</button>
          </fieldset>
        </div>
        <footer className="shrink-0 border-t border-borde px-4 py-3 sm:px-6">
          {error && <p role="alert" className="mb-3 text-sm text-butter-muted">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={guardando} onClick={onCerrar} className="boton-secundario min-h-11 px-4 text-sm">{tr('Cancelar')}</button>
            <button type="submit" disabled={guardando} className="flex min-h-11 items-center gap-2 rounded-lg bg-teal px-4 text-sm text-butter hover:bg-green disabled:opacity-40"><Check size={17} />{guardando ? tr('Guardando…') : tr('Guardar estructura')}</button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}
