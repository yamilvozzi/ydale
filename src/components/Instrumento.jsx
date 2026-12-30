import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { useCuenta } from '../context/cuenta'
import { tr } from '../i18n/index.js'
import { instrumentos } from '../lib/instrumentos/registro'

export function InstrumentoActivo() {
  const { perfil, activo, cambiarInstrumento } = useCuenta()
  if (!perfil.secundarios.length) return null
  return <select className="min-h-11 min-w-0 rounded-lg border border-borde bg-superficie px-2 text-sm"
    aria-label={tr('Instrumento activo')} value={activo} onChange={e => cambiarInstrumento(e.target.value)}>
    {[perfil.principal, ...perfil.secundarios].map(id =>
      <option key={id} value={id}>{tr(instrumentos[id].nombre)}</option>)}
  </select>
}

// La elección de un elemento nuevo no modifica el perfil ni los demás diagramas.
export default function Instrumento({ datos, onChange, disabled, soloDiapason }) {
  const contexto = useInstrumentoNuevo()
  const id = datos.contexto?.instrumento ?? 'guitarra'
  if (!onChange) return <p className="mb-3 text-xs text-butter-muted">{tr(instrumentos[id].nombre)}</p>
  return <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-butter-muted">
    {tr('Instrumento')}
    <select className="min-h-10 rounded-lg border border-borde bg-fondo px-3 text-butter"
      value={id} disabled={disabled} onChange={e => onChange(contexto(e.target.value))}>
      {Object.values(instrumentos).filter(ficha => !soloDiapason || ficha.diapason).map(ficha =>
        <option key={ficha.id} value={ficha.id}>{tr(ficha.nombre)}</option>)}
    </select>
  </label>
}
