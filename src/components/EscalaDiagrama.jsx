import Diapason from './Diapason'
import { X } from 'lucide-react'
import { useMemo, useState } from 'react'
import SelectorAcordeEscala from './SelectorAcordeEscala'
import { acordesVisibles, obtenerMarcadoresEscalaConAcorde } from '../lib/resaltadoEscala'
import { NOTAS } from '../lib/escalas'

const resaltadoVacio = { acordes: [], seleccionado: null }
const vistaPredeterminada = { modo: 'Notas', gradosDestacados: [] }
const gradosResaltables = [3, 5, 7]

export default function EscalaDiagrama({ escala, onResaltado, exploracion }) {
  const { tonica, tipo } = escala
  const claveEscala = `${tonica}:${tipo}`
  const [vista, setVista] = useState(() => ({ claveEscala, ...vistaPredeterminada }))
  const [resaltadoLocal, setResaltadoLocal] = useState(resaltadoVacio)
  const { acordes, seleccionado } = onResaltado ? escala.resaltado ?? resaltadoVacio : resaltadoLocal
  const cambiarResaltado = onResaltado ?? setResaltadoLocal
  function setSeleccionado(id) {
    exploracion?.limpiarGrado()
    if (id !== seleccionado) cambiarResaltado({ acordes, seleccionado: id })
  }
  const visibles = acordesVisibles(tonica, acordes)
  const activo = exploracion?.grado ? null : seleccionado
  const nombreSeleccionado = exploracion?.grado?.cifrado ?? visibles.find(acorde => acorde.id === activo)?.nombre
  const patron = exploracion?.patron
  const notas = useMemo(
    () => obtenerMarcadoresEscalaConAcorde(tonica, tipo, nombreSeleccionado),
    [tonica, tipo, nombreSeleccionado],
  )
  if (vista.claveEscala !== claveEscala) setVista({ claveEscala, ...vistaPredeterminada })
  const gradosPresentes = new Set([...notas.values()].map(({ grado }) => grado))

  function alternarGrado(grado) {
    setVista(actual => ({
      ...actual,
      gradosDestacados: actual.gradosDestacados.includes(grado)
        ? actual.gradosDestacados.filter(destacado => destacado !== grado)
        : [...actual.gradosDestacados, grado],
    }))
  }

  function agregar(nombre) {
    if (visibles.some(acorde => acorde.nombre === nombre)) return
    return cambiarResaltado({ acordes: [...acordes, { id: globalThis.crypto.randomUUID(), nombre, tonica }], seleccionado })
  }

  return (
    <div className="escala-diagrama">
      <div className="escala-grafico rounded-lg focus-visible:outline-2 focus-visible:outline-butter"
        role="button" tabIndex={0} aria-label="Mostrar todas las notas de la escala" aria-pressed={!nombreSeleccionado}
        onClick={() => setSeleccionado(null)}
        onKeyDown={evento => {
          if (['Enter', ' ', 'Escape'].includes(evento.key)) { evento.preventDefault(); setSeleccionado(null) }
        }}
      >
        <Diapason
          ventana={patron}
          etiqueta={`Diapasón de la escala ${tonica} ${tipo}`}
          obtenerMarcador={(cuerda, traste, nota) => {
            const marcador = notas.get(nota)
            if (!marcador) return null
            const posicion = patron?.posiciones.find(p => p.cuerda === cuerda && p.traste === traste)
            if (patron && !posicion) return null
            const midi = exploracion?.sonando
            return {
              ...marcador,
              sonando: midi != null && (posicion ? posicion.midi === midi : NOTAS[midi % 12] === nota),
              etiquetaIntervalo: vista.modo === 'Grados' ? marcador.intervalo : undefined,
              gradoDestacado: vista.gradosDestacados.includes(marcador.grado) ? marcador.grado : undefined,
            }
          }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-borde pt-3">
        <div role="group" aria-label="Acordes de la escala" className="flex min-w-0 flex-[1_1_15rem] items-center gap-2">
          <SelectorAcordeEscala onAgregar={agregar} />
          {visibles.length > 0 && <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-0.5 [scrollbar-width:thin]">
            {visibles.map(acorde => <span key={acorde.id} className={`inline-flex shrink-0 items-center rounded-lg border ${activo === acorde.id ? 'border-butter bg-teal text-butter' : 'border-borde bg-fondo text-butter-muted'}`}>
              <button type="button" aria-pressed={activo === acorde.id} onClick={() => setSeleccionado(acorde.id)} className="min-h-11 rounded-l-lg px-3 text-sm hover:text-butter focus-visible:outline-2 focus-visible:outline-butter">{acorde.nombre}</button>
              <button type="button" aria-label={`Quitar ${acorde.nombre} de la escala`} onClick={() => {
                cambiarResaltado({ acordes: acordes.filter(actual => actual.id !== acorde.id), seleccionado: seleccionado === acorde.id ? null : seleccionado })
              }} className="flex min-h-11 min-w-8 items-center justify-center rounded-r-lg hover:text-butter focus-visible:outline-2 focus-visible:outline-butter"><X size={12} /></button>
            </span>)}
          </div>}
        </div>
        <div role="group" aria-label="Visualización de la escala" className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1 max-[22rem]:gap-x-0.5">
          {['Notas', 'Grados'].map(modo => (
            <button key={modo} type="button" aria-pressed={vista.modo === modo}
              onClick={() => setVista(actual => ({ ...actual, modo }))}
              className="boton-funcion boton-funcion-compacto escala-control min-w-11 rounded-lg px-2.5 text-xs max-[22rem]:px-1.25">
              {modo}
            </button>
          ))}
          {gradosResaltables.map(grado => (
            <button key={grado} type="button" data-grado={grado} disabled={!gradosPresentes.has(grado)}
              aria-pressed={vista.gradosDestacados.includes(grado)} onClick={() => alternarGrado(grado)}
              className="boton-funcion boton-funcion-compacto escala-control min-w-11 rounded-lg px-2.5 text-xs">
              {grado}ª
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
