import PistonesTrompeta, { LecturaTrompeta } from './PistonesTrompeta'
import { useState } from 'react'
import { tr } from '../i18n/index.js'
import { instrumentoBreve, vistaGraficoActual } from '../lib/vistaGraficoDiapason'
import { vistaTrompeta } from '../lib/vistaTrompeta'

const control = 'campo-control px-2 text-xs sm:text-sm'

export default function TrompetaDiagrama({ datos, original, vistaGrafico, onVistaGrafico, mostrarReferencia, onAlternarReferencia, sinTitulo = false }) {
  const [local, guardar] = useState(null)
  const claveVista = original.tonica + ':' + (original.tipo ?? original.calidad)
  const vista = vistaGraficoActual(claveVista, onVistaGrafico ? vistaGrafico : local)
  const cambiar = cambios => (onVistaGrafico ?? guardar)({ ...vista, ...cambios, claveVista })
  const { titulo, notas, registros, inicio, leyenda, guia } = vistaTrompeta(datos, vista, mostrarReferencia)
  return <div className="recorrido-trompeta space-y-3 text-center">
    {!sinTitulo && <div>
      <h3 className="tarjeta-nombre">{titulo}</h3>
      <p className="text-xs text-butter-muted">{instrumentoBreve(datos)}</p>
    </div>}
    <div className="flex flex-wrap items-center justify-center gap-2">
      <LecturaTrompeta className={control} escrita={vista.escrita} onChange={escrita => cambiar({ escrita })} />
      <select className={control} aria-label={tr('Registro y dirección')} value={inicio}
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
    <ol className="mx-auto flex max-w-2xl flex-wrap justify-center gap-1.5">
      {notas.map(n => <li key={n.midi + ':' + n.grado} className="flex min-w-14 flex-col items-center gap-1 rounded-lg border border-borde bg-fondo/50 px-1 py-2">
        <strong className="text-sm">{n.principal}</strong>
        <span className="text-xs text-butter-muted">{n.secundaria}</span>
        <PistonesTrompeta nota={n} alternativa={vista.alternativas?.[n.midi]}
          onAlternar={valor => cambiar({ alternativas: { ...vista.alternativas, [n.midi]: valor } })} />
      </li>)}
    </ol>
    <p className="text-xs text-butter-muted">{leyenda}</p>
    {guia && <p className="text-sm">{tr('Escala de referencia')} · {guia}</p>}
  </div>
}
