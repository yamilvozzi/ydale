import { diagramaLlaves, marcoSaxo } from '../lib/llavesSaxo'
import { RefreshCw } from 'lucide-react'
import { tr } from '../i18n/index.js'

export function LecturaTrompeta({ escrita, onChange, className = 'campo-control text-xs' }) {
  return <select className={className} aria-label={tr('Lectura')} value={escrita ? 'parte' : 'real'}
    onChange={e => onChange(e.target.value === 'parte')}>
    <option value="real">{tr('Tonalidad de concierto')}</option>
    <option value="parte">{tr('Tonalidad escrita')}</option>
  </select>
}

function LlavesSaxo({ llaves }) {
  const teclas = diagramaLlaves(llaves)
  const activas = teclas.filter(t => t.activa).map(t => t.etiqueta)
  return <svg className="llaves-saxo" role="img" aria-label={tr('Llaves') + ' · ' + (activas.join(', ') || tr('Libre'))}
    viewBox={marcoSaxo} width="80" height="184" strokeWidth="1.65">
    {teclas.map(({ id, etiqueta, activa, ...forma }) =>
      <ellipse key={id} {...forma} stroke={activa ? 'var(--piston)' : 'var(--color-butter-muted)'}
        fill={activa ? 'var(--piston)' : 'none'}>
        <title>{etiqueta}</title>
      </ellipse>)}
  </svg>
}

export default function DigitacionViento({ nota, alternativa = 0, onAlternar }) {
  const contador = (alternativa + 1) + '/' + nota.opciones.length
  return <>
    {nota.llaves !== undefined ? <LlavesSaxo llaves={nota.llaves} /> : <>
      <span className="my-1 grid gap-1.5" aria-label={tr('Pistones')} role="group">
        {nota.pistones.map((presionado, i) => <span key={i} role="img"
          aria-label={(i + 1) + ' · ' + tr(presionado ? 'Presionado' : 'Libre')}
          className={'size-4 rounded-full border-2 border-butter-muted ' + (presionado ? 'bg-[var(--piston)]' : '')} />)}
      </span>
      <span className="text-xs text-butter-muted">H{nota.parcial}</span>
    </>}
    {nota.opciones.length > 1 && <button type="button" className="digitacion-alternativa"
      data-alternativa={alternativa > 0 || undefined} title={tr('Cambiar digitación')}
      aria-label={[tr('Cambiar digitación'), nota.nombre, contador].join(' · ')}
      onClick={() => onAlternar((alternativa + 1) % nota.opciones.length)}>
      <span><RefreshCw aria-hidden="true" size={12} />{contador}</span>
    </button>}
  </>
}
