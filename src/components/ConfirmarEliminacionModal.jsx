import { tr } from '../i18n/index.js'
import { useEffect, useId, useRef, useState } from 'react'

export default function ConfirmarEliminacionModal({ mensaje, titulo, onCancelar, onConfirmar, preguntaComoTitulo = false, destructiva = false, etiquetaConfirmar = tr('ELIMINAR') }) {
  const dialogo = useRef(null)
  const cancelar = useRef(null)
  const enviando = useRef(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(false)
  const id = useId()

  useEffect(() => {
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.current.showModal()
    cancelar.current.focus()
    return () => {
      document.body.style.overflow = overflow
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])

  async function confirmar() {
    if (enviando.current) return
    enviando.current = true
    setOcupado(true)
    setError(false)
    try {
      if (await onConfirmar() === false) {
        setError(true)
      } else {
        onCancelar()
      }
    } catch {
      setError(true)
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      role="alertdialog"
      aria-labelledby={`${id}-titulo`}
      aria-describedby={preguntaComoTitulo ? undefined : `${id}-mensaje`}
      aria-busy={ocupado}
      onCancel={(evento) => { evento.preventDefault(); if (!enviando.current) onCancelar() }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto superficie-modal p-5"
    >
      <h2 id={`${id}-titulo`} className="break-words text-lg modal-titulo">{titulo ?? (preguntaComoTitulo ? mensaje : tr('Confirmar eliminación'))}</h2>
      {!preguntaComoTitulo && <p id={`${id}-mensaje`} className="mt-3 break-words text-sm text-butter-muted">{mensaje}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-butter-muted">{tr('No se pudo completar la acción. Probá de nuevo.')}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button ref={cancelar} type="button" disabled={ocupado} onClick={onCancelar} className="boton-secundario px-4 py-2 text-xs">{tr('CANCELAR')}</button>
        <button type="button" disabled={ocupado} onClick={confirmar} className={`rounded-lg px-4 py-2 text-xs disabled:opacity-50 ${destructiva ? 'text-white bg-red-700 hover:bg-red-800' : 'text-butter bg-teal hover:bg-green'}`}>{etiquetaConfirmar}</button>
      </div>
    </dialog>
  )
}
