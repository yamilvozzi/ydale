import AcordeTrompeta from './AcordeTrompeta'
import { resumenAcordeBajo, vocesAcordeBajo } from '../lib/vistaAcordeBajo'
import { claveAcordeTrompeta, tituloTrompeta, vistaAcordeTrompeta } from '../lib/vistaTrompeta'
import { vistaGraficoActual } from '../lib/vistaGraficoDiapason'
import { vistaElemento } from '../lib/espacioTrabajo'
import { esTrompeta } from '../lib/instrumentos/registro'
import { instrumentoBreve } from '../lib/vistaGraficoDiapason'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { useContext, useRef, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, Trash2 } from 'lucide-react'
import AcordeDiagrama from './AcordeDiagrama'
import EscalaDiagrama from './EscalaDiagrama'
import ArpegioDiagrama from './ArpegioDiagrama'
import { tituloArpegio } from '../lib/arpegios'
import { tituloEscala } from '../lib/escalas'
import { datosConGrafia, tonicaEnarmonica } from '../lib/enarmoniaDiapason'
import { ContextoVistasDiapasones } from '../context/vistasDiapasones'

const grupos = { escala: 'Escalas', acorde: 'Acordes', arpegio: 'Arpegios', diapason: 'Escalas y arpegios' }
const sinPatronesActivos = []

function nombreTarjeta(tipo, datos) {
  if (tipo === 'escala') return tituloEscala(datos)
  if (tipo === 'arpegio') return tituloArpegio(datos)
  return cifrado(datos.nombre) || tr('Sin nombre')
}

function SignoEnarmonico({ bemol }) {
  return <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
    {bemol ? <path d="M6 1.5v12.75c2.6-1.4 5-3.1 5-5.2 0-2.35-2.85-2.4-5-.55" /> :
      <path d="M6 2v12m4-13v12M3.75 6.75l8.5-2.5m-8.5 7l8.5-2.5" />}
  </svg>
}

function Tarjeta({ tipo, datos, disabled, onEditar, onEliminar, onResaltado, arrastreDesdeDiagrama, contextoArrastre, onMover }) {
  const esDiapason = tipo !== 'acorde'
  const referenciaTrompeta = !esDiapason && esTrompeta(datos)
  const voces = esDiapason ? [] : vocesAcordeBajo(datos)
  const resumen = resumenAcordeBajo(datos, voces)
  const arrastreDiagrama = arrastreDesdeDiagrama && !referenciaTrompeta
  const contexto = useContext(ContextoVistasDiapasones)
  const vista = (esDiapason || referenciaTrompeta) ? vistaElemento(contexto?.vistas, datos) : undefined
  const visibles = datosConGrafia(datos, vista?.preferenciaEnarmonica)
  const claveVista = referenciaTrompeta ? claveAcordeTrompeta(datos) : datos.tonica + ':' + (datos.tipo ?? datos.calidad)
  const grafico = vistaGraficoActual(claveVista, vista?.grafico)
  const nombre = referenciaTrompeta ? vistaAcordeTrompeta(datos, grafico).titulo :
    esTrompeta(datos) ? tituloTrompeta(visibles, grafico.escrita) : nombreTarjeta(tipo, visibles)
  const referencia = tipo === 'arpegio' && datos.escalaReferencia
  const referenciaActiva = Boolean(vista?.referenciaActiva)
  const tonicaAlternativa = contexto && esDiapason ? tonicaEnarmonica(visibles.tonica) : undefined
  const cambiarVista = cambios => contexto?.actualizarVista(datos.id, { ...cambios, instrumento: datos.contexto?.instrumento ?? 'guitarra' })
  const propsVista = contexto ? { vistaGrafico: vista?.grafico, onVistaGrafico: grafico => cambiarVista({ grafico }) } : {}
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: datos.id, disabled, data: { tipo, nombre, ...contextoArrastre } })
  const mover = <button
    type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
    disabled={disabled} aria-label={tr('Mover {{v0}}', { v0: nombre })} title={tr('Mover {{v0}}', { v0: nombre })}
    onClick={onMover ? () => onMover(datos) : undefined} aria-haspopup={onMover ? 'dialog' : undefined}
    className="tarjeta-control tarjeta-mover"
  ><GripVertical aria-hidden="true" /></button>
  const editar = <button type="button" disabled={disabled} onClick={() => onEditar(datos)} aria-label={tr('Editar {{v0}}', { v0: nombre })} title={tr('Editar')} className="tarjeta-control"><Pencil aria-hidden="true" /></button>
  const eliminar = <button type="button" disabled={disabled} onClick={() => onEliminar(datos)} aria-label={tr('Eliminar {{v0}}', { v0: nombre })} title={tr('Eliminar')} className="tarjeta-control tarjeta-eliminar"><Trash2 aria-hidden="true" /></button>

  return <article
    ref={setNodeRef}
    // Sólo traslación: nunca escalar el diapasón al pasar sobre una tarjeta de otro ancho.
    style={{ transform: CSS.Translate.toString(transform), transition }}
    className={`tarjeta-musical ${esDiapason ? 'tarjeta-escala' : 'tarjeta-acorde'}${isDragging ? ' tarjeta-arrastrando' : ''}`}
    data-destino={contextoArrastre && isOver && !isDragging || undefined}
  >
    <header className="tarjeta-cabecera">
      {esDiapason && <div className="tarjeta-mover-sector flex">
        {mover}
        {tonicaAlternativa && (
          <button type="button" disabled={disabled} className="tarjeta-control"
            aria-label={tr('Mostrar como {{v0}}', { v0: cifrado(tonicaAlternativa) })} title={tr('Mostrar como {{v0}}', { v0: cifrado(tonicaAlternativa) })}
            onClick={() => cambiarVista({ preferenciaEnarmonica: visibles.tonica === datos.tonica ? tonicaAlternativa.at(-1) : null })}>
            <SignoEnarmonico bemol={tonicaAlternativa.endsWith('b')} />
          </button>
        )}
      </div>}
      <div className="min-w-0 text-center">
        <h3 className="tarjeta-nombre">{nombre}</h3>
        <p className="text-xs text-butter-muted">{instrumentoBreve(datos)}{voces.length === 1 && ' · ' + tr('Una voz')}</p>
      </div>
      {esDiapason && <div className="tarjeta-editar-sector">{editar}{eliminar}</div>}
    </header>
    <div
      className={esDiapason ? 'min-w-0' : 'min-w-0 overflow-x-auto'}
      data-arrastrable={arrastreDiagrama || undefined}
      onMouseDown={arrastreDiagrama ? listeners?.onMouseDown : undefined}
      onTouchStart={arrastreDiagrama ? listeners?.onTouchStart : undefined}
    >
      {tipo === 'escala' && <EscalaDiagrama conPatrones sinTitulo {...propsVista}
        escala={onResaltado || !contexto ? datos : { ...datos, resaltado: vista?.resaltado }} tonicaVisible={visibles.tonica}
        onResaltado={onResaltado ? resaltado => onResaltado({ ...datos, resaltado }) :
          contexto ? resaltado => cambiarVista({ resaltado }) : undefined} />}
      {tipo === 'arpegio' && <ArpegioDiagrama conPatrones sinTitulo {...propsVista} arpegio={datos} arpegioVisible={visibles} mostrarReferencia={referenciaActiva}
        onAlternarReferencia={referencia ? () => cambiarVista({ referenciaActiva: !referenciaActiva }) : undefined}
        patronesActivos={referencia ? vista?.patrones ?? sinPatronesActivos : undefined}
        onPatrones={referencia ? patrones => cambiarVista({ patrones }) : undefined} />}
      {referenciaTrompeta && <AcordeTrompeta acorde={datos} sinTitulo {...propsVista} />}
      {tipo === 'acorde' && !referenciaTrompeta && <AcordeDiagrama acorde={datos} />}
    </div>
    {resumen && <details className="px-1 text-center text-xs text-butter-muted">
      <summary className="mx-auto w-fit cursor-pointer py-2">{tr('Ver voces')}</summary>
      <p>{resumen}</p>
    </details>}
    {tipo === 'acorde' && <footer className="tarjeta-controles">{mover}{!referenciaTrompeta && editar}{eliminar}</footer>}
  </article>
}

export function ListaTarjetasOrdenables({ tipo, items, disabled, onEditar, onEliminar, onResaltado, arrastreDesdeDiagrama, ocupada, contextoArrastre, onMover }) {
  const enFilas = tipo === 'acorde' || items.some(esTrompeta)
  return <SortableContext items={items} strategy={enFilas ? rectSortingStrategy : verticalListSortingStrategy}>
    <div role="group" aria-label={tr(grupos[tipo])} aria-busy={ocupada} className={enFilas ? 'flex min-w-0 flex-wrap items-start gap-3' : 'flex min-w-0 flex-col gap-4'}>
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
      if (await onReordenar(nuevos) === false) throw new Error(tr('Guardado rechazado'))
    } catch {
      setError(tr('No se pudo guardar el orden. Revisá la conexión o el almacenamiento e intentá de nuevo.'))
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
        screenReaderInstructions: { draggable: tr('Para mover, presioná espacio. Usá las flechas para elegir la posición, espacio para soltar y Escape para cancelar.') },
        announcements: {
          onDragStart: ({ active }) => tr('Moviendo {{v0}}, posición {{v1}} de {{v2}}.', { v0: nombre(active.id), v1: posicion(active.id), v2: visibles.length }),
          onDragOver: ({ over }) => over ? tr('Posición {{v0}} de {{v1}}.', { v0: posicion(over.id), v1: visibles.length }) : tr('Fuera de la lista.'),
          onDragEnd: ({ over }) => over ? tr('Soltado en la posición {{v0}}.', { v0: posicion(over.id) }) : tr('Movimiento cancelado.'),
          onDragCancel: () => tr('Movimiento cancelado. Se conserva el orden anterior.'),
        },
      }}
    >
      <ListaTarjetasOrdenables tipo={tipo} items={visibles} disabled={disabled || Boolean(pendientes)}
        onEditar={onEditar} onEliminar={onEliminar} onResaltado={onResaltado} ocupada={Boolean(pendientes)} />
    </DndContext>
  </div>
}
