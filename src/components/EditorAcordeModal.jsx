import { esBajo } from '../lib/instrumentos/registro'
import Instrumento from './Instrumento'
import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { representacionDe } from '../lib/instrumentos/representacion'
import { tr } from '../i18n/index.js'
import { cifrado, entradaMusical } from '../lib/notacion.js'
import { Check, CircleDot, Minus, Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import AcordeDiagrama from './AcordeDiagrama'

const botonTrastes = 'boton-funcion boton-funcion-compacto grid w-11 place-items-center rounded-lg'

export default function EditorAcordeModal({ acorde, onCerrar, onGuardar, guardando = false, errorGuardado = '' }) {
  const contexto = useInstrumentoNuevo()
  const [instrumento, cambiar] = useState(() => acorde ? acorde.contexto : contexto())
  const { editor, diapason } = representacionDe({ contexto: instrumento })
  const { normalizarAcorde, redimensionarAcorde, TRASTES_MANUALES_MAX, TRASTES_MANUALES_MIN, ultimoTrasteOcupado } = editor
  const [borrador, setBorrador] = useState(() => acorde
    ? { ...normalizarAcorde(acorde), nombre: cifrado(acorde.nombre ?? '') }
    : normalizarAcorde({ ...editor.crearAcordePara(instrumento), ventanaManual: true }))
  const [seleccionandoTonica, setSeleccionandoTonica] = useState(false)
  const dialogo = useRef(null)
  const nombre = useRef(null)
  const tituloId = useId()
  const cantidad = borrador.trastes.length
  const fueraDeRango = esBajo(borrador) && borrador.trastes.some((valor, columna) =>
    borrador.posiciones.some(fila => fila[columna] === 'presionada') &&
    !(editor.numeroTraste(valor) >= 1 && editor.numeroTraste(valor) <= diapason.completos))
  const reduccionBloqueada = cantidad > TRASTES_MANUALES_MIN && ultimoTrasteOcupado(borrador)

  useEffect(() => {
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.current.showModal()
    nombre.current.focus()
    return () => {
      document.body.style.overflow = overflow
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])

  function enviar(e) {
    e.preventDefault()
    if (fueraDeRango) return
    const original = acorde?.nombre
    onGuardar({ ...borrador, nombre: borrador.nombre === cifrado(original) ? original : entradaMusical(borrador.nombre.trim()) })
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={tituloId}
      onCancel={(evento) => { evento.preventDefault(); if (!guardando) onCerrar() }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto superficie-modal p-4 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] sm:p-6"
    >
      <form
        onSubmit={enviar}
        className="flex flex-col"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={tituloId} className="text-lg modal-titulo">{acorde && !acorde.esNuevo ? tr('Editar acorde') : tr('Nuevo acorde')}</h2>
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label={tr('Cerrar editor de acorde')}
            className="rounded-lg p-2 text-butter-muted hover:bg-fondo hover:text-butter"
          >
            <X size={20} />
          </button>
        </div>

        <fieldset disabled={guardando} className="min-w-0">
        <Instrumento soloDiapason datos={borrador} disabled={guardando || borrador.posiciones.some(fila => fila.some(v => v !== 'vacio'))}
          onChange={acorde ? null : contexto => {
            cambiar(contexto)
            setBorrador({ ...borrador, contexto, posiciones: representacionDe({ contexto }).diapason.posicionesVacias(cantidad) })
          }} />
        <label className="mb-5 flex flex-col gap-1">
          <span className="text-xs uppercase tracking-wide text-butter-muted">{tr('Nombre del acorde')}</span>
          <input
            ref={nombre}
            value={borrador.nombre}
            onChange={(e) => setBorrador({ ...borrador, nombre: e.target.value })}
            placeholder="C, Am, C/E, G7, Fmaj7…"
            className="rounded-lg border border-borde bg-fondo p-3 text-butter placeholder:text-butter-muted focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal/30"
          />
        </label>

        <div className="rounded-lg border border-borde bg-fondo/40 p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-wide text-butter-muted">{tr('Diapasón')}</p>
            <button
              type="button"
              aria-pressed={seleccionandoTonica}
              onClick={() => setSeleccionandoTonica((actual) => !actual)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${seleccionandoTonica ? 'border-butter bg-butter text-fondo' : 'border-borde text-butter-muted hover:border-teal hover:text-butter'}`}
            >
              <CircleDot size={16} />
              {tr('Marcar tónica')}
            </button>
          </div>
          <div role="group" aria-label={tr('Cantidad de trastes')} className="flex items-center justify-center gap-1">
            <button type="button" aria-label={tr('Quitar un traste')} className={botonTrastes}
              disabled={cantidad <= TRASTES_MANUALES_MIN || reduccionBloqueada}
              aria-describedby={reduccionBloqueada ? `${tituloId}-trastes` : undefined}
              onClick={() => setBorrador(actual => redimensionarAcorde(actual, -1))}>
              <Minus size={16} aria-hidden="true" />
            </button>
            <output className="min-w-16 text-center text-xs tabular-nums" aria-live="polite">{cantidad} {tr('trastes')}</output>
            <button type="button" aria-label={tr('Agregar un traste')} className={botonTrastes}
              disabled={cantidad >= TRASTES_MANUALES_MAX}
              onClick={() => setBorrador(actual => redimensionarAcorde(actual, 1))}>
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          {reduccionBloqueada && (
            <p id={`${tituloId}-trastes`} className="mb-2 text-center text-xs text-butter-muted">
              {tr('Quitá o mové las marcas de la última columna para reducir el diapasón.')}
            </p>
          )}
          <div className="overflow-x-auto px-1 pb-2 pt-2">
            <AcordeDiagrama
              acorde={borrador}
              editable
              onChange={(valor) => setBorrador(normalizarAcorde(valor))}
              modoTonica={seleccionandoTonica}
              onTonicaSeleccionada={() => setSeleccionandoTonica(false)}
            />
          </div>
        </div>

        </fieldset>
        {fueraDeRango && <p role="alert" className="text-sm text-butter-muted">{tr('El bajo admite trastes del 1 al 20.')}</p>}
        {errorGuardado && <p role="alert" className="mt-4 text-sm text-butter-muted">{errorGuardado}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className="boton-secundario px-4 py-2"
          >
            {tr('Cancelar')}
          </button>
          <button
            type="submit"
            disabled={guardando || fueraDeRango}
            className="flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-butter transition-colors hover:bg-green disabled:opacity-50"
          >
            <Check size={18} />
            {tr('Guardar')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
