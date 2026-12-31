import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { tr } from '../i18n/index.js'
import { vistaGraficoActual } from '../lib/vistaGraficoDiapason'
import { vistaTrompeta } from '../lib/vistaTrompeta'

const control = 'campo-control px-2 text-xs sm:text-sm'

export default function TrompetaDiagrama({ datos, original, vistaGrafico, onVistaGrafico, mostrarReferencia, onAlternarReferencia }) {
  const [local, guardar] = useState(null)
  const claveVista = original.tonica + ':' + (original.tipo ?? original.calidad)
  const vista = vistaGraficoActual(claveVista, onVistaGrafico ? vistaGrafico : local)
  const cambiar = cambios => (onVistaGrafico ?? guardar)({ ...vista, ...cambios, claveVista })
  const { titulo, original: concierto, notas, registros, inicio, leyenda, guia } = vistaTrompeta(datos, vista, mostrarReferencia)
  return <div className="space-y-3 text-center">
    <div className="flex flex-wrap items-center justify-center gap-2">
      <select className={control} aria-label={tr('Lectura')} value={vista.escrita ? 'parte' : 'real'}
        onChange={e => cambiar({ escrita: e.target.value === 'parte' })}>
        <option value="real">{tr('Concierto')}</option>
        <option value="parte">{tr('Escrita')}</option>
      </select>
      <select className={control} aria-label={tr('Registro')} value={inicio}
        onChange={e => cambiar({ inicio: Number(e.target.value) })}>
        {registros.map(r => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
      </select>
      <select className={control} aria-label={tr(datos.tipo ? 'Visualización de la escala' : 'Visualización del arpegio')} value={vista.modo}
        onChange={e => cambiar({ modo: e.target.value })}>
        {['Notas','Grados'].map(m => <option key={m} value={m}>{tr(m)}</option>)}
      </select>
      {onAlternarReferencia && <button className="boton-funcion boton-funcion-compacto escala-control rounded-lg px-3 text-xs" type="button" aria-pressed={mostrarReferencia}
        onClick={onAlternarReferencia}>{tr('Escala de referencia')}</button>}
    </div>
    <p className="text-sm font-semibold">{titulo}{concierto && <span className="block text-xs font-normal text-butter-muted">{concierto}</span>}</p>
    <ol className="mx-auto flex max-w-64 sm:max-w-2xl flex-wrap justify-center gap-1.5">
      {notas.map(n => <li key={n.midi} className="flex min-w-14 flex-col items-center gap-1 rounded-lg border border-borde bg-fondo/50 px-1 py-2">
        <strong className="text-sm">{n.principal}</strong>
        <span className="text-xs text-butter-muted">{n.secundaria}</span>
        <span className="my-1 grid gap-1.5" aria-label={tr('Pistones')} role="group">
          {n.pistones.map((presionado, i) => <span key={i} role="img"
            aria-label={(i + 1) + ' · ' + tr(presionado ? 'Presionado' : 'Libre')}
            className={'size-4 rounded-full border-2 border-butter ' + (presionado ? 'bg-butter' : '')} />)}
        </span>
        <span className="text-xs text-butter-muted">H{n.parcial}</span>
        {n.opciones.length > 1 && <button className="boton-funcion inline-flex min-w-11 items-center justify-center gap-1 rounded-lg px-1 text-xs"
          type="button" aria-pressed={Boolean(vista.alternativas?.[n.midi])} aria-label={tr('Cambiar digitación') + ' · ' + n.nombre}
          onClick={() => cambiar({ alternativas: { ...vista.alternativas,
            [n.midi]: ((vista.alternativas?.[n.midi] ?? 0) + 1) % n.opciones.length } })}>
          <RefreshCw aria-hidden="true" size={12} /> {(vista.alternativas?.[n.midi] ?? 0) + 1}/{n.opciones.length}
        </button>}
      </li>)}
    </ol>
    <p className="text-xs text-butter-muted">{leyenda}</p>
    {guia && <p className="text-sm">{tr('Escala de referencia')} · {guia}</p>}
  </div>
}
