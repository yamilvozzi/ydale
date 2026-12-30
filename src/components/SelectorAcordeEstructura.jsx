import { cifrado, entradaMusical } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { validarNombreAcordeBloque } from '../lib/bloquesPizarra'
import { filtrarAcordes } from '../lib/catalogoAcordes'

export default function SelectorAcordeEstructura({ acordes, existente, onElegir, onQuitar, onCerrar }) {
  const id = useId()
  const panel = useRef(null)
  const [consulta, setConsulta] = useState('')
  const nombre = entradaMusical(consulta.trim())
  const valido = validarNombreAcordeBloque(nombre)
  const sugerencias = nombre ? filtrarAcordes(nombre).slice(0, 12) : []
  const guardados = [...new Set(acordes.map(acorde => acorde.nombre.trim() || tr('Sin nombre')))]

  useEffect(() => { panel.current.scrollIntoView({ block: 'nearest' }) }, [])

  return <div ref={panel} role="group" aria-label={tr('Elegir acorde')} className="mt-2 w-full max-w-md rounded-lg border border-borde bg-superficie p-3">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm text-butter">{tr('Buscar o escribir un acorde')}</label>
      <button type="button" data-cerrar-selector-acordes onClick={onCerrar} aria-label={tr('Cerrar selector de acordes')}
        className="accion-icono rounded-lg text-butter-muted hover:bg-fondo"><X size={16} /></button>
    </div>
    <div className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-butter-muted" />
        <input id={id} list={`${id}-sugerencias`} maxLength={64} autoComplete="off" spellCheck={false}
          value={consulta} onChange={evento => setConsulta(evento.target.value)} placeholder="Am, F♯m7, D/F♯"
          onKeyDown={evento => {
            if (evento.key !== 'Enter' || evento.nativeEvent.isComposing) return
            evento.preventDefault()
            if (valido) onElegir(nombre)
          }}
          className="min-h-11 w-full rounded-lg border border-borde bg-fondo pl-9 pr-2 text-base text-butter focus:border-teal focus:outline-none sm:text-sm" />
        <datalist id={`${id}-sugerencias`}>{sugerencias.map(acorde => <option key={acorde.nombre} value={cifrado(acorde.nombre)} />)}</datalist>
      </div>
      <button type="button" disabled={!valido} onClick={() => onElegir(nombre)}
        className="min-h-11 rounded-lg bg-teal px-3 text-sm text-butter hover:bg-green disabled:opacity-40">{existente ? tr('Cambiar') : tr('Insertar')}</button>
    </div>
    {guardados.length > 0 && <div role="group" aria-label={tr('Acordes de la canción')} className="mt-3 border-t border-borde pt-2">
      <p className="mb-1 text-xs text-butter-muted">{tr('De la pestaña Acordes')}</p>
      <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
        {guardados.map(acorde => <button key={acorde} type="button" aria-pressed={existente?.nombre === acorde}
          onClick={() => onElegir(acorde)}
          className="min-h-11 max-w-full wrap-anywhere rounded-lg border border-borde px-3 text-sm text-nota-tonica hover:bg-fondo aria-pressed:border-nota-tonica"
        >{cifrado(acorde)}</button>)}
      </div>
    </div>}
    {existente && <button type="button" onClick={onQuitar} className="mt-2 min-h-11 rounded-lg px-2 text-xs text-butter-muted hover:bg-fondo hover:text-butter">{tr('Quitar de la letra')}</button>}
  </div>
}
