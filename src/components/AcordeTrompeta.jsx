import { useState } from 'react'
import { tr } from '../i18n/index.js'
import { vistaGraficoActual } from '../lib/vistaGraficoDiapason'
import { claveAcordeTrompeta, vistaAcordeTrompeta } from '../lib/vistaTrompeta'
import DigitacionViento, { LecturaTrompeta } from './DigitacionViento'

export default function AcordeTrompeta({ acorde, vistaGrafico, onVistaGrafico, sinTitulo = false }) {
  const [local, guardar] = useState(null)
  const claveVista = claveAcordeTrompeta(acorde)
  const vista = vistaGraficoActual(claveVista, onVistaGrafico ? vistaGrafico : local)
  const cambiar = cambios => (onVistaGrafico ?? guardar)({ ...vista, ...cambios, claveVista })
  const { titulo, notas } = vistaAcordeTrompeta(acorde, vista)
  if (!notas.length) return null

  return <div className="space-y-2 text-center">
    {!sinTitulo && <h3 className="tarjeta-nombre">{titulo}</h3>}
    <p className="text-xs text-butter-muted">{tr('Referencia armónica · Una nota por vez')}</p>
    <LecturaTrompeta escrita={vista.escrita} onChange={escrita => cambiar({ escrita })} />
    <ul className="mx-auto flex max-w-3xl flex-wrap justify-center gap-1.5" aria-label={tr('Composición')}>
      {notas.map((n, i) => <li key={i} className="flex min-w-14 flex-col items-center gap-1 rounded-lg border border-borde bg-fondo/50 px-1 py-2">
        <strong className="text-sm">{n.nombre}</strong>
        <span className="text-xs text-butter-muted">{n.intervalo}</span>
        <DigitacionViento nota={n} alternativa={vista.alternativas?.[n.midi]}
          onAlternar={valor => cambiar({ alternativas: { ...vista.alternativas, [n.midi]: valor } })} />
      </li>)}
    </ul>
  </div>
}
