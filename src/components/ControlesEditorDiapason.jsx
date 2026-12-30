import { tonicaEnarmonica } from '../lib/teoria/notas'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { Check } from 'lucide-react'
import { claseDeNota } from '../lib/circuloQuintas'
import { NOTAS, TIPOS_ESCALA } from '../lib/escalas'

export function SelectorTonica({ titulo, tonica, onChange, enfocar = true, concierto = false }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs uppercase tracking-wide text-butter-muted">{titulo}{concierto && ' · ' + tr('Concierto')}</legend>
      <div className="grid grid-cols-6 gap-2">
        {NOTAS.map(nota => {
          const seleccionada = claseDeNota(tonica) === claseDeNota(nota)
          const nombre = seleccionada ? tonica : concierto ? tonicaEnarmonica(nota) ?? nota : nota
          return (
            <button key={nota} type="button" autoFocus={enfocar && seleccionada} aria-pressed={seleccionada}
              onClick={() => onChange(concierto && seleccionada ? tonicaEnarmonica(nombre) ?? nombre : nombre)}
              className={`rounded-lg border px-2 py-2.5 text-sm transition-colors ${
                seleccionada
                  ? 'border-teal bg-teal text-butter'
                  : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'
              }`}>
              {cifrado(nombre)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function SelectorTipoEscala({ tipo, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs uppercase tracking-wide text-butter-muted">{tr('Escala o modo')}</legend>
      <div className="grid grid-cols-5 gap-1 sm:gap-2">
        {TIPOS_ESCALA.map(({ valor, etiqueta }) => (
          <button key={valor} type="button" aria-pressed={tipo === valor} onClick={() => onChange(valor)}
            className={`rounded-lg border px-1 py-2.5 text-[10px] transition-colors sm:px-3 sm:text-sm ${
              tipo === valor
                ? 'border-teal bg-teal text-butter'
                : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'
            }`}>
            {tr(etiqueta)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function AccionesEditorDiapason({ onCerrar, guardando = false }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button type="button" onClick={onCerrar} className="boton-secundario px-4 py-2">
        {tr('Cancelar')}
      </button>
      <button type="submit" disabled={guardando}
        className="flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-butter transition-colors hover:bg-green disabled:opacity-50">
        <Check size={18} />
        {guardando ? tr('Guardando…') : tr('Guardar')}
      </button>
    </div>
  )
}
