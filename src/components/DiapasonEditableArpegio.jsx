import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { useLayoutEffect, useRef } from 'react'
import LineasDiapason from './LineasDiapason'
import MarcadorNota from './MarcadorNota'
import { AFINACION, PUNTOS_DE_TRASTE, TRASTES_DE_REFERENCIA, notaEnTraste } from '../lib/escalas'
import { longitudVentana } from '../lib/digitacionesArpegio'

const clave = ({ fila, traste }) => `${fila}:${traste}`
const textoEstado = { activa: 'Elegir', origen: 'Cancelar selección de', alternativa: 'Trasladar a' }

export default function DiapasonEditableArpegio({ notas, inicio, activos, origen, alternativas, onSeleccionar }) {
  const desplazable = useRef(null)
  useLayoutEffect(() => {
    const area = desplazable.current
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2
  }, [inicio])
  const trastes = Array.from({ length: longitudVentana }, (_, i) => inicio + i)
  const activas = new Set(activos.map(clave))
  const equivalentes = new Set(alternativas.map(clave))

  return <div ref={desplazable} className="overflow-x-auto rounded-lg" role="region" tabIndex={0}
    aria-label={tr('Diapasón editable, trastes {{v0}} a {{v1}}', { v0: inicio, v1: trastes.at(-1) })}>
    <div className="digitacion-diapason" style={{ '--digitacion-columnas': trastes.length }}>
      <div className="digitacion-celdas mb-5">
        {trastes.map(traste => <span key={traste} className="text-center text-sm font-bold text-butter">
          {traste === 0 || traste === inicio || traste === trastes.at(-1) || TRASTES_DE_REFERENCIA.includes(traste) ? traste : ''}
        </span>)}
      </div>
      <div className="digitacion-celdas">
        {AFINACION.map((abierta, cuerda) => trastes.map(traste => {
          const punto = { fila: AFINACION.length - 1 - cuerda, traste }
          const k = clave(punto)
          const nota = notas.get(notaEnTraste(abierta, traste))
          const estado = origen && clave(origen) === k ? 'origen' :
            equivalentes.has(k) ? 'alternativa' : activas.has(k) ? 'activa' : undefined
          return <div key={`${cuerda}:${traste}`} className={`relative ${cuerda === 5 ? 'h-0' : 'h-11'}`}>
            <LineasDiapason traste={traste > 0} cejuela={traste === 1} />
            {PUNTOS_DE_TRASTE[traste]?.includes(cuerda) && <span aria-hidden="true" className="diagrama-punto-traste" />}
            {nota && <MarcadorNota nota={nota.nota} esTonica={nota.esTonica} esAtenuada={!estado} />}
            {estado && <button type="button" className="digitacion-nota-pulsable" data-estado={estado}
              aria-label={tr('{{v0}} {{v1}}, cuerda {{v2}}, traste {{v3}}', { v0: tr(textoEstado[estado]), v1: cifrado(nota.nota), v2: cuerda + 1, v3: traste })}
              aria-pressed={estado === 'alternativa' ? undefined : estado === 'origen'}
              onClick={() => onSeleccionar(punto)} />}
          </div>
        }))}
      </div>
    </div>
  </div>
}
