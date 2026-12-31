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
  const contador = (alternativa + 1) + '/' + nota.opciones.length
  return <>
    <span className="my-1 grid gap-1.5" aria-label={tr('Pistones')} role="group">
      {nota.pistones.map((presionado, i) => <span key={i} role="img"
        aria-label={(i + 1) + ' · ' + tr(presionado ? 'Presionado' : 'Libre')}
        className={'size-4 rounded-full border-2 border-butter-muted ' + (presionado ? 'bg-[var(--piston)]' : '')} />)}
    </span>
    <span className="text-xs text-butter-muted">H{nota.parcial}</span>
    {nota.opciones.length > 1 && <button type="button" className="digitacion-alternativa"
      data-alternativa={alternativa > 0 || undefined} title={tr('Cambiar digitación')}
      aria-label={[tr('Cambiar digitación'), nota.nombre, contador].join(' · ')}
      onClick={() => onAlternar((alternativa + 1) % nota.opciones.length)}>
      <span><RefreshCw aria-hidden="true" size={12} />{contador}</span>
    </button>}
  </>
}
