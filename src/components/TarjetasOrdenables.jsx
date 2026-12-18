import { useContext, useRef, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Circle, GripVertical, Pencil, Trash2 } from 'lucide-react'
import AcordeDiagrama from './AcordeDiagrama'
import EscalaDiagrama from './EscalaDiagrama'
import ArpegioDiagrama from './ArpegioDiagrama'
import { tituloArpegio } from '../lib/arpegios'
import { tituloEscala } from '../lib/escalas'
import { nombreEscalaReferencia } from '../lib/referenciaArpegio'
import { ContextoVistasArpegios } from '../context/vistasArpegios'

const grupos = { escala: 'Escalas', acorde: 'Acordes', diapason: 'Escalas y arpegios' }
const sinPatronesActivos = []

function nombreTarjeta(tipo, datos) {
  if (tipo === 'escala') return tituloEscala(datos)
  if (tipo === 'arpegio') return tituloArpegio(datos)
  return datos.nombre || 'Sin nombre'
}

function Tarjeta({ tipo, datos, disabled, onEditar, onEliminar, onResaltado, arrastreDesdeDiagrama, contextoArrastre, onMover }) {
  const nombre = nombreTarjeta(tipo, datos)
  const esDiapason = tipo !== 'acorde'
  const referencia = tipo === 'arpegio' && datos.escalaReferencia
  const contexto = useContext(ContextoVistasArpegios)
  const vistaArpegio = referencia ? contexto?.vistas.get(datos.id) : undefined
  const referenciaActiva = Boolean(vistaArpegio?.referenciaActiva)
  const cambiarVista = cambios => contexto?.actualizarVista(datos.id, cambios)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: datos.id, disabled, data: { tipo, nombre, ...contextoArrastre } })
  const mover = <button
    type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
    disabled={disabled} aria-label={`Mover ${nombre}`} title={`Mover ${nombre}`}
    onClick={onMover ? () => onMover(datos) : undefined} aria-haspopup={onMover ? 'dialog' : undefined}
    className="tarjeta-control tarjeta-mover"
  ><GripVertical aria-hidden="true" /></button>
  const editar = <button type="button" disabled={disabled} onClick={() => onEditar(datos)} aria-label={`Editar ${nombre}`} title="Editar" className="tarjeta-control"><Pencil aria-hidden="true" /></button>
  const eliminar = <button type="button" disabled={disabled} onClick={() => onEliminar(datos)} aria-label={`Eliminar ${nombre}`} title="Eliminar" className="tarjeta-control tarjeta-eliminar"><Trash2 aria-hidden="true" /></button>

  return <article
    ref={setNodeRef}
    // Sólo traslación: nunca escalar el diapasón al pasar sobre una tarjeta de otro ancho.
    style={{ transform: CSS.Translate.toString(transform), transition }}
    className={`tarjeta-musical ${esDiapason ? 'tarjeta-escala' : 'tarjeta-acorde'}${isDragging ? ' tarjeta-arrastrando' : ''}`}
    data-destino={contextoArrastre && isOver && !isDragging || undefined}
  >
    <header className={referencia ? 'tarjeta-cabecera tarjeta-cabecera-referencia' : 'tarjeta-cabecera'}>
      {esDiapason && <div className="tarjeta-mover-sector">{mover}</div>}
      <h3 className="tarjeta-nombre" title={nombre}>{nombre}</h3>
      {esDiapason && <div className="tarjeta-editar-sector">{editar}{eliminar}</div>}
      {referencia && <button type="button" aria-pressed={referenciaActiva}
        title="Escala de referencia" onClick={() => cambiarVista({ referenciaActiva: !referenciaActiva })}
        className="boton-funcion boton-funcion-compacto escala-control tarjeta-referencia rounded-lg px-2.5 text-xs">
        <span className="flex items-center gap-1.5">
          <Circle size={10} aria-hidden="true" className="shrink-0 text-butter-muted" />
          {nombreEscalaReferencia(referencia)}
        </span>
      </button>}
    </header>
    <div
      className={esDiapason ? 'min-w-0' : 'min-w-0 overflow-x-auto'}
      data-arrastrable={arrastreDesdeDiagrama || undefined}
      onMouseDown={arrastreDesdeDiagrama ? listeners?.onMouseDown : undefined}
      onTouchStart={arrastreDesdeDiagrama ? listeners?.onTouchStart : undefined}
    >
      {tipo === 'escala' && <EscalaDiagrama conPatrones escala={datos} onResaltado={onResaltado && (resaltado => onResaltado({ ...datos, resaltado }))} />}
      {tipo === 'arpegio' && <ArpegioDiagrama conPatrones arpegio={datos} mostrarReferencia={referenciaActiva}
        patronesActivos={referencia ? vistaArpegio?.patrones ?? sinPatronesActivos : undefined}
        onPatrones={referencia ? patrones => cambiarVista({ patrones }) : undefined} />}
      {tipo === 'acorde' && <AcordeDiagrama acorde={datos} />}
    </div>
    {tipo === 'acorde' && <footer className="tarjeta-controles">{mover}{editar}{eliminar}</footer>}
  </article>
}

export function ListaTarjetasOrdenables({ tipo, items, disabled, onEditar, onEliminar, onResaltado, arrastreDesdeDiagrama, ocupada, contextoArrastre, onMover }) {
  return <SortableContext items={items} strategy={tipo === 'acorde' ? rectSortingStrategy : verticalListSortingStrategy}>
    <div role="group" aria-label={grupos[tipo]} aria-busy={ocupada} className={tipo === 'acorde' ? 'flex min-w-0 flex-wrap items-start gap-3' : 'flex min-w-0 flex-col gap-4'}>
      {items.map(datos => <Tarjeta key={datos.id} tipo={tipo === 'diapason' ? datos.tipoElemento : tipo} datos={datos} disabled={disabled}
        onEditar={onEditar} onEliminar={onEliminar} onResaltado={onResaltado} arrastreDesdeDiagrama={arrastreDesdeDiagrama}
        contextoArrastre={contextoArrastre} onMover={onMover}
      />)}
    </div>
  </SortableContext>
}

/** Ordenamiento de las tarjetas dentro de su grupo. */
export default function TarjetasOrdenables({ tipo, items, onReordenar, onEditar, onEliminar, onResaltado, disabled = false }) {
  const [pendientes, setPendientes] = useState(null)
  const [error, setError] = useState('')
  const guardando = useRef(false)
  const visibles = pendientes ?? items
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function moverEntre(desde, hasta) {
    if (disabled || guardando.current || desde < 0 || hasta < 0 || hasta >= items.length || desde === hasta) return
    const nuevos = arrayMove(items, desde, hasta)
    guardando.current = true
    setPendientes(nuevos)
    setError('')
    try {
      if (await onReordenar(nuevos) === false) throw new Error('Guardado rechazado')
    } catch {
      setError('No se pudo guardar el orden. Revisá la conexión o el almacenamiento e intentá de nuevo.')
    } finally {
      guardando.current = false
      setPendientes(null)
    }
  }

  function alSoltar({ active, over }) {
    if (over) moverEntre(items.findIndex(({ id }) => id === active.id), items.findIndex(({ id }) => id === over.id))
  }

  const posicion = (id) => visibles.findIndex((item) => item.id === id) + 1
  const nombre = id => {
    const datos = visibles.find(item => item.id === id) ?? {}
    return nombreTarjeta(tipo === 'diapason' ? datos.tipoElemento : tipo, datos)
  }
  return <div className="min-w-0">
    {error && <p role="alert" className="mb-3 text-sm text-butter-muted">{error}</p>}
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={alSoltar}
      accessibility={{
        screenReaderInstructions: { draggable: 'Para mover, presioná espacio. Usá las flechas para elegir la posición, espacio para soltar y Escape para cancelar.' },
        announcements: {
          onDragStart: ({ active }) => `Moviendo ${nombre(active.id)}, posición ${posicion(active.id)} de ${visibles.length}.`,
          onDragOver: ({ over }) => over ? `Posición ${posicion(over.id)} de ${visibles.length}.` : 'Fuera de la lista.',
          onDragEnd: ({ over }) => over ? `Soltado en la posición ${posicion(over.id)}.` : 'Movimiento cancelado.',
          onDragCancel: () => 'Movimiento cancelado. Se conserva el orden anterior.',
        },
      }}
    >
      <ListaTarjetasOrdenables tipo={tipo} items={visibles} disabled={disabled || Boolean(pendientes)}
        onEditar={onEditar} onEliminar={onEliminar} onResaltado={onResaltado} ocupada={Boolean(pendientes)} />
    </DndContext>
  </div>
}
