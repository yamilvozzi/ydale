import { ArrowRight, Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import CirculoQuintas from './CirculoQuintas'
import { calcularTonalidad, claseDeNota, mostrarNota, nombreAcorde, seleccionCirculo } from '../lib/circuloQuintas'

export default function CirculoQuintasModal({ onCerrar, escalas, onUsar, disabled, error }) {
  const dialogo = useRef(null)
  const cerrar = useRef(null)
  const id = useId()
  const [seleccion, setSeleccion] = useState({ tonica: 'C', modo: 'mayor' })
  const tonalidad = calcularTonalidad(seleccion.tonica, seleccion.modo)
  const indice = escalas.findIndex(e => e.tonica === seleccion.tonica && e.tipo === seleccion.modo)
  const tieneEquivalente = claseDeNota(seleccion.tonica) === (seleccion.modo === 'mayor' ? 6 : 3)
  const equivalente = seleccion.tonica.includes('b')
    ? seleccion.modo === 'mayor' ? 'F#' : 'D#'
    : seleccion.modo === 'mayor' ? 'Gb' : 'Eb'

  useEffect(() => {
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    const modal = dialogo.current
    document.body.style.overflow = 'hidden'
    modal.showModal()
    cerrar.current.focus()
    return () => {
      modal.close()
      document.body.style.overflow = overflow
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])

  return (
    <dialog ref={dialogo} aria-labelledby={`${id}-titulo`}
      onCancel={(evento) => { evento.preventDefault(); onCerrar() }}
      className="circulo-modal fixed inset-0 m-auto overflow-y-auto rounded-xl border border-borde bg-superficie text-butter shadow-2xl backdrop:bg-black/70"
    >
      <header className="circulo-modal-cabecera">
        <h2 id={`${id}-titulo`} className="text-lg modal-titulo">Círculo de quintas</h2>
        <button ref={cerrar} type="button" onClick={onCerrar} aria-label="Cerrar círculo de quintas" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-butter-muted hover:bg-fondo hover:text-butter focus-visible:outline-2 focus-visible:outline-butter"><X size={20} /></button>
      </header>
      <CirculoQuintas tonalidad={tonalidad} onSeleccionar={destino => setSeleccion(seleccionCirculo(destino))} />
      <footer className="circulo-modal-pie">
        <p className="lab-notas" aria-label="Notas de la tonalidad">
          {tonalidad.acordes.map(a => <span key={a.grado}>{mostrarNota(a.tonica)}</span>)}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {tieneEquivalente && <button type="button" onClick={() => setSeleccion({ ...seleccion, tonica: equivalente })} className="min-h-11 rounded-lg border border-borde px-3 text-xs text-butter-muted hover:bg-fondo hover:text-butter">
            Ver como {nombreAcorde(equivalente, seleccion.modo)}
          </button>}
          <button type="button" className="lab-agregar" disabled={disabled}
            onClick={() => onUsar({ tonica: seleccion.tonica, tipo: seleccion.modo }, indice)}>
            {indice < 0 ? <Plus size={16} /> : <ArrowRight size={16} />}
            {indice < 0 ? 'Agregar' : 'Ver'} escala de {mostrarNota(seleccion.tonica)} {seleccion.modo}
          </button>
        </div>
        {error && <p role="alert" className="text-xs">{error}</p>}
      </footer>
    </dialog>
  )
}
