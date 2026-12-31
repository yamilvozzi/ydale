import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { useLayoutEffect, useRef } from 'react'
import LineasDiapason from './LineasDiapason'
import MarcadorNota from './MarcadorNota'

const clave = ({ fila, traste }) => `${fila}:${traste}`
const textoEstado = { activa: 'Elegir', origen: 'Cancelar selección de', alternativa: 'Trasladar a' }

export default function DiapasonEditableArpegio({ diapason, longitudVentana, notas, inicio, activos, origen, alternativas, onSeleccionar }) {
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
        {trastes.map(traste => <span key={traste} className="text-center text-sm font-semibold text-butter">
          {traste === 0 || traste === inicio || traste === trastes.at(-1) || diapason.referencias.includes(traste) ? traste : ''}
        </span>)}
      </div>
      <div className="digitacion-celdas">
        {diapason.cuerdas.map(({ cuerda, fila, ultima }) => trastes.map(traste => {
          const punto = { fila, traste }
          const k = clave(punto)
          const nota = notas.get(diapason.nota(cuerda, traste))
          const estado = origen && clave(origen) === k ? 'origen' :
            equivalentes.has(k) ? 'alternativa' : activas.has(k) ? 'activa' : undefined
          return <div key={`${cuerda}:${traste}`} className={`relative ${ultima ? 'h-0' : 'h-11'}`}>
            <LineasDiapason traste={traste > 0} cejuela={traste === 1} />
            {diapason.puntos[traste]?.includes(cuerda) && <span aria-hidden="true" className="diagrama-punto-traste" />}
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
