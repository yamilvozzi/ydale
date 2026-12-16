import { Plus, WandSparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { RAICES_ACORDES } from '../lib/catalogoAcordes'
import { claseDeNota, mostrarNota } from '../lib/circuloQuintas'
import { crearEscala, NOTAS, obtenerMarcadoresEscala, TIPOS_ESCALA } from '../lib/escalas'
import { analizarSeleccion, armonizar, patronesEscala } from '../lib/exploracionPizarra'
import { acordesVisibles } from '../lib/resaltadoEscala'
import EscalaDiagrama from './EscalaDiagrama'
import EscucharPizarra from './EscucharPizarra'

export default function ExploradorEscala({ escala, onResaltado, onGenerar }) {
  const { tonica, tipo, resaltado } = escala
  const [septimas, setSeptimas] = useState(false)
  const [indice, setIndice] = useState(null)
  const [posicion, setPosicion] = useState('')
  const [sonando, setSonando] = useState(null)
  const marcadores = useMemo(() => obtenerMarcadoresEscala(tonica, tipo), [tonica, tipo])
  const patrones = useMemo(() => patronesEscala(marcadores), [marcadores])
  const patron = patrones[posicion]
  const acordes = armonizar(marcadores, septimas)
  const grado = acordes[indice]
  const chip = acordesVisibles(tonica, resaltado?.acordes ?? []).find(a => a.id === resaltado?.seleccionado)
  const { notas, fuera, melodía, cifrado } = analizarSeleccion(marcadores, grado, chip?.nombre, patron)
  const sistema = patrones.length === 5 ? 'Caja pentatónica' : '3 por cuerda'

  return <div className="escala-diagrama laboratorio-escala">
    <div className="lab-controles">
      {acordes.length > 0 && <>
        <select className="lab-selector" aria-label="Armonización" value={septimas ? '7' : '3'}
          onChange={e => setSeptimas(e.target.value === '7')}>
          <option value="3">Tríadas</option>
          <option value="7">Séptimas</option>
        </select>
        <div className="lab-acordes" role="group" aria-label="Acordes por grado">
          {acordes.map((a, i) => <button key={a.grado} type="button" aria-pressed={indice === i}
            aria-label={`${a.grado} · ${a.nombre}`} title={a.notas.map(mostrarNota).join(' · ')}
            onClick={() => setIndice(indice === i ? null : i)}>
            <span>{a.grado}</span>
            <strong data-largo={a.nombre.length >= 5 || undefined}>{mostrarNota(a.notas[0])}{a.nombre.slice(a.notas[0].length)}</strong>
          </button>)}
        </div>
      </>}
      {patrones.length > 0 && <select className="lab-selector lab-patron" aria-label="Posición en el diapasón"
        value={posicion} onChange={e => setPosicion(e.target.value)}>
        <option value="">Todo el diapasón</option>
        <optgroup label={patrones.length === 5 ? 'Dos notas por cuerda' : 'Tres notas por cuerda'}>
          {patrones.map((p, i) => <option key={i} value={i}>
            {sistema} · {p.intervalo} ({mostrarNota(p.nota)})
          </option>)}
        </optgroup>
      </select>}
    </div>
    <div className="lab-lectura">
      <EscucharPizarra alturas={melodía} onNota={setSonando}
        etiqueta={patron ? 'Escuchar posición' : cifrado ? 'Escuchar arpegio en la escala' : 'Escuchar escala'} />
      <div className="lab-notas" aria-live="polite">
        {cifrado && <strong>{grado?.nombre ?? cifrado}</strong>}
        {notas.map((nota, i) => {
          const clase = claseDeNota(nota)
          const intervalo = marcadores.get(NOTAS[clase])?.intervalo
          return <span key={i} className={intervalo ? '' : 'lab-fuera'} data-sonando={sonando != null && sonando % 12 === clase || undefined}
            title={intervalo ? `Grado ${intervalo} de la escala` : 'Fuera de la escala'}>
            {mostrarNota(nota)}<small>{intervalo ?? '×'}</small>
          </span>
        })}
        {fuera.length > 0 && <small>Fuera de la escala · {fuera.map(mostrarNota).join(', ')}</small>}
      </div>
      {cifrado && <button type="button" className="lab-posiciones" onClick={() => onGenerar(cifrado)}
        aria-label={`Ver posiciones de ${cifrado}`}>
        <WandSparkles size={16} /> Posiciones
      </button>}
    </div>
    <EscalaDiagrama escala={escala} onResaltado={onResaltado}
      exploracion={{ patron, grado, sonando, limpiarGrado: () => setIndice(null) }} />
  </div>
}

// Permite probar la herramienta antes de crear el primer elemento del borrador.
export function PruebaEscala({ onAgregar, onGenerar }) {
  const [escala, setEscala] = useState(crearEscala)
  return <section className="tarjeta-musical tarjeta-escala lab-prueba" aria-label="Exploración libre">
    <header className="lab-cabecera">
      <h2>Exploración libre</h2>
      <select className="lab-selector" aria-label="Tónica de prueba" value={escala.tonica}
        onChange={e => setEscala({ ...escala, tonica: e.target.value })}>
        {RAICES_ACORDES.slice(0, 17).map(n => <option key={n} value={n}>{mostrarNota(n)}</option>)}
      </select>
      <select className="lab-selector" aria-label="Escala de prueba" value={escala.tipo}
        onChange={e => setEscala({ ...escala, tipo: e.target.value })}>
        {TIPOS_ESCALA.map(t => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
      </select>
      <button type="button" className="lab-agregar" onClick={() => onAgregar(escala)}><Plus size={16} />Agregar escala</button>
    </header>
    <ExploradorEscala key={escala.tipo} escala={escala} onGenerar={onGenerar}
      onResaltado={resaltado => setEscala({ ...escala, resaltado })} />
  </section>
}
