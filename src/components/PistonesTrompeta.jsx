import { RefreshCw } from 'lucide-react'
import { tr } from '../i18n/index.js'

export function LecturaTrompeta({ escrita, onChange, className = 'campo-control text-xs' }) {
  return <select className={className} aria-label={tr('Lectura')} value={escrita ? 'parte' : 'real'}
    onChange={e => onChange(e.target.value === 'parte')}>
    <option value="real">{tr('Tonalidad de concierto')}</option>
    <option value="parte">{tr('Tonalidad escrita')}</option>
  </select>
}

export default function PistonesTrompeta({ nota, alternativa = 0, onAlternar }) {
  return <>
    <span className="my-1 grid gap-1.5" aria-label={tr('Pistones')} role="group">
      {nota.pistones.map((presionado, i) => <span key={i} role="img"
        aria-label={(i + 1) + ' · ' + tr(presionado ? 'Presionado' : 'Libre')}
        className={'size-4 rounded-full border-2 border-butter-muted ' + (presionado ? 'bg-[color-mix(in_srgb,var(--color-teal)_72%,var(--color-butter))]' : '')} />)}
    </span>
    <span className="text-xs text-butter-muted">H{nota.parcial}</span>
    {nota.opciones.length > 1 && <button className="boton-funcion boton-funcion-compacto digitacion-alternativa inline-flex min-w-11 items-center justify-center gap-1 rounded-lg px-1 text-[11px]"
      type="button" aria-pressed={Boolean(alternativa)} aria-label={tr('Cambiar digitación') + ' · ' + nota.nombre}
      onClick={() => onAlternar((alternativa + 1) % nota.opciones.length)}>
      <RefreshCw aria-hidden="true" size={11} /> {alternativa + 1}/{nota.opciones.length}
    </button>}
  </>
}
