import { Check } from 'lucide-react'
import { claseDeNota } from '../lib/circuloQuintas'
import { NOTAS, TIPOS_ESCALA } from '../lib/escalas'

export function SelectorTonica({ titulo, tonica, onChange, enfocar = true }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs uppercase tracking-wide text-butter-muted">{titulo}</legend>
      <div className="grid grid-cols-6 gap-2">
        {NOTAS.map(nota => {
          const seleccionada = claseDeNota(tonica) === claseDeNota(nota)
          const nombre = seleccionada ? tonica : nota
          return (
            <button key={nota} type="button" autoFocus={enfocar && seleccionada} aria-pressed={seleccionada}
              onClick={() => onChange(nombre)}
              className={`rounded-lg border px-2 py-2.5 text-sm transition-colors ${
                seleccionada
                  ? 'border-teal bg-teal text-butter'
                  : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'
              }`}>
              {nombre}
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
      <legend className="mb-2 text-xs uppercase tracking-wide text-butter-muted">Escala o modo</legend>
      <div className="grid grid-cols-5 gap-1 sm:gap-2">
        {TIPOS_ESCALA.map(({ valor, etiqueta }) => (
          <button key={valor} type="button" aria-pressed={tipo === valor} onClick={() => onChange(valor)}
            className={`rounded-lg border px-1 py-2.5 text-[10px] transition-colors sm:px-3 sm:text-sm ${
              tipo === valor
                ? 'border-teal bg-teal text-butter'
                : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'
            }`}>
            {etiqueta}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function AccionesEditorDiapason({ onCerrar, guardando = false }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button type="button" onClick={onCerrar} className="rounded-lg px-4 py-2 text-butter-muted hover:bg-fondo">
        Cancelar
      </button>
      <button type="submit" disabled={guardando}
        className="flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-butter transition-colors hover:bg-green disabled:opacity-50">
        <Check size={18} />
        {guardando ? 'Guardando…' : 'Guardar'}
      </button>
    </div>
  )
}
