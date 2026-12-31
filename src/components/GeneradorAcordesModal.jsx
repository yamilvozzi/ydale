import TrompetaDiagrama from './TrompetaDiagrama'
import { gradoOmitidoBajo } from '../lib/instrumentos/bajo/acordes'
import { instrumentoBreve } from '../lib/vistaGraficoDiapason'
import { esBajo as esInstrumentoBajo, esTrompeta, instrumentos } from '../lib/instrumentos/registro'
import Instrumento from './Instrumento'
import { useInstrumentoNuevo } from '../hooks/useInstrumentoNuevo'
import { representacionDe } from '../lib/instrumentos/representacion'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Diapason from './Diapason'
import { filtrarAcordes } from '../lib/catalogoAcordes'
import { interpretarAcorde } from '../lib/generadorAcordes'

const estiloSelector = (activo) => `min-h-9 rounded-lg border px-1.5 py-1.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-butter disabled:cursor-not-allowed disabled:opacity-40 sm:px-2 sm:text-xs ${activo
  ? 'border-teal bg-teal text-butter'
  : 'border-borde bg-fondo text-butter-muted hover:border-teal hover:text-butter'}`

function Selector({ titulo, opciones, valor, onChange, className = '', disabled = false, columnas = 'grid-cols-4' }) {
  return (
    <fieldset disabled={disabled} className={`min-w-0 ${className}`}>
      <legend className={`mb-1 text-xs uppercase tracking-wide text-butter-muted ${disabled ? 'opacity-40' : ''}`}>{titulo}</legend>
      <div className={`grid ${columnas} gap-1`}>
        {opciones.map((opcion) => (
          <button key={tr(opcion)} type="button" disabled={disabled} aria-pressed={valor === opcion} onClick={() => onChange(opcion)} className={estiloSelector(valor === opcion)}>
            {tr(opcion)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Interruptor({ etiqueta, activo, onChange, disabled = false, className = '' }) {
  return (
    <button type="button" role="switch" aria-checked={activo} disabled={disabled} onClick={onChange} className={`${estiloSelector(activo)} flex items-center gap-2 ${className}`}>
      <span aria-hidden="true" className={`flex h-3.5 w-6 shrink-0 items-center rounded-full px-0.5 ${activo ? 'bg-butter' : 'bg-borde'}`}>
        <span className={`h-2.5 w-2.5 rounded-full transition-transform ${activo ? 'translate-x-2.5 bg-teal' : 'bg-butter-muted'}`} />
      </span>
      {etiqueta}
    </button>
  )
}

export default function GeneradorAcordesModal({ onCerrar, onElegir, onEditar, onArpegio, guardando = false, errorGuardado = '' }) {
  const inicial = useInstrumentoNuevo()
  const [contexto, cambiar] = useState(() => inicial())
  const adaptador = representacionDe({ contexto })
  const esBajo = esInstrumentoBajo({ contexto })
  const trompeta = esTrompeta({ contexto })
  const { propuestasDelModal, propuestaAEditable } = adaptador
  const dialogo = useRef(null)
  const buscador = useRef(null)
  const opcionTactil = useRef(null)
  const lista = useRef(null)
  const diapasón = useRef(null)
  const id = useId()
  const [consulta, setConsulta] = useState('')
  const [acorde, setAcorde] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [indice, setIndice] = useState(0)
  const [grupo, setGrupo] = useState('auto')
  const [voces, setVoces] = useState('auto')
  const [vistaTrompeta, setVistaTrompeta] = useState(null)
  const [cuerdas, setCuerdas] = useState('AUTO')
  const [bajo, setBajo] = useState(false)
  const [completo, setCompleto] = useState(false)
  const [zona, setZona] = useState('TODAS')
  const [posicion, setPosicion] = useState(0)
  const interpretado = useMemo(() => interpretarAcorde(consulta), [consulta])
  const catalogo = filtrarAcordes(consulta)
  const opciones = interpretado && !catalogo.some(({ nombre }) => nombre === interpretado.nombre)
    ? [interpretado, ...catalogo] : catalogo
  const bajoActivo = bajo || Boolean(interpretado?.bajo)
  const propuestas = useMemo(() => propuestasDelModal?.(interpretado, { cuerdas, zona, bajo, completo, grupo, voces }) ?? [],
    [propuestasDelModal, interpretado, cuerdas, zona, bajo, completo, grupo, voces])
  const propuesta = propuestas[posicion]
  const arpegio = trompeta && interpretado && { tonica: interpretado.raiz.nombre, calidad: interpretado.calidad, contexto }
  const notaIndividual = esBajo && voces === '1'
  const nombrePropuesta = propuesta?.nombre ?? (notaIndividual ? interpretado?.raiz.nombre : interpretado?.nombre)
  const motivoBajo = grupo !== 'auto' && voces !== 'auto' && Number(voces) > Number(grupo.at(-1)) - Number(grupo[0]) + 1
    ? 'El grupo tiene menos cuerdas que las voces elegidas.'
    : 'Ninguna posición conserva los grados esenciales y el bajo indicado dentro de una extensión cómoda.'
  function cambiarInstrumento(valor) {
    cambiarFiltro(cambiar, valor)
    setGrupo('auto')
    setVoces('auto')
  }

  function cambiarFiltro(setter, valor) {
    setter(valor)
    setPosicion(0)
  }

  useEffect(() => {
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.current.showModal()
    // El diálogo recibe el foco sin activar el autocomplete al abrir.
    return () => {
      document.body.style.overflow = overflow
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])

  useEffect(() => {
    if (abierto) lista.current?.children[indice]?.scrollIntoView({ block: 'nearest' })
  }, [indice, abierto])

  useEffect(() => {
    if (!abierto) return
    const cerrarDesdeFuera = (evento) => {
      if (buscador.current && !buscador.current.contains(evento.target)) setAbierto(false)
    }
    // Pointer cubre mouse, touch y lápiz, incluido el scrollbar nativo.
    // El foco puede volver al diálogo al tocar una opción o el scrollbar;
    // ese cambio de foco no implica una interacción fuera del buscador.
    document.addEventListener('pointerdown', cerrarDesdeFuera, true)
    return () => {
      document.removeEventListener('pointerdown', cerrarDesdeFuera, true)
    }
  }, [abierto])

  useEffect(() => {
    const contenedor = diapasón.current
    if (!propuesta || !contenedor) return
    const marcadores = [...contenedor.querySelectorAll('.diagrama-nota')]
    if (!marcadores.length) return
    const izquierda = contenedor.getBoundingClientRect().left
    const extremos = marcadores.map((marcador) => marcador.getBoundingClientRect())
    const centro = (Math.min(...extremos.map((r) => r.left)) + Math.max(...extremos.map((r) => r.right))) / 2
    contenedor.scrollTo({ left: contenedor.scrollLeft + centro - izquierda - contenedor.clientWidth / 2 })
  }, [propuesta])

  function seleccionar(opcion) {
    setAcorde(opcion)
    setConsulta(cifrado(opcion.nombre))
    setAbierto(false)
    setIndice(0)
    setPosicion(0)
  }

  function manejarTecla(evento) {
    if (evento.key === 'Tab') {
      setAbierto(false)
    } else if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      setAbierto(true)
      const paso = evento.key === 'ArrowDown' ? 1 : -1
      setIndice((actual) => abierto ? Math.max(0, Math.min(opciones.length - 1, actual + paso)) : 0)
    } else if (evento.key === 'Enter') {
      evento.preventDefault()
      if (abierto && opciones[indice]) seleccionar(opciones[indice])
      else if (interpretado) seleccionar(interpretado)
    } else if (evento.key === 'Escape' && abierto) {
      evento.preventDefault()
      evento.stopPropagation()
      setAbierto(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      tabIndex={-1}
      autoFocus
      aria-labelledby={`${id}-titulo`}
      onCancel={(evento) => { evento.preventDefault(); if (abierto) setAbierto(false); else if (!guardando) onCerrar() }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-6xl overflow-y-auto superficie-modal p-4 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`${id}-titulo`} className="text-lg modal-titulo">{tr('Generador de acordes')}</h2>
        <button type="button" onClick={onCerrar} disabled={guardando} aria-label={tr('Cerrar generador de acordes')} className="rounded-lg p-2 text-butter-muted hover:bg-fondo hover:text-butter"><X size={20} /></button>
      </div>

      <Instrumento datos={{ contexto }} disabled={guardando} onChange={cambiarInstrumento} />
      <fieldset disabled={guardando} className={`mb-3 grid min-w-0 items-start gap-3 ${trompeta ? 'max-w-sm' : esBajo
        ? 'sm:grid-cols-3' : 'grid-cols-[minmax(0,1fr)_10.25rem] lg:grid-cols-[minmax(9rem,1fr)_10.5rem_minmax(17rem,1.75fr)_10.5rem] lg:gap-x-5'}`}>
        <div className="min-w-0">
          <label htmlFor={`${id}-busqueda`} className="mb-1 block text-xs uppercase tracking-wide text-butter-muted">{tr('ACORDE')}</label>
          <div ref={buscador} className="relative" onKeyDown={manejarTecla}>
            <div className="relative">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-butter-muted" />
              <input
                id={`${id}-busqueda`}
                role="combobox"
                aria-label={tr('Buscar acorde')}
                aria-autocomplete="list"
                aria-expanded={abierto}
                aria-controls={`${id}-lista`}
                aria-activedescendant={abierto && opciones[indice] ? `${id}-opcion-${indice}` : undefined}
                autoComplete="off"
                spellCheck={false}
                value={consulta}
                placeholder={tr('Acorde')}
                onFocus={() => setAbierto(true)}
                onClick={() => setAbierto(true)}
                onChange={(evento) => { setConsulta(evento.target.value); setAcorde(null); setIndice(0); setPosicion(0); setAbierto(true) }}
                className="h-9 w-full rounded-lg border border-borde bg-fondo pl-9 pr-2 text-base text-butter placeholder:text-butter-muted focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal/30 sm:text-sm"
              />
            </div>
            {abierto && (
              <div className="absolute left-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-lg border border-borde bg-superficie shadow-xl">
                <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label={tr('Acordes')} className="max-h-52 overflow-y-auto overscroll-contain p-1">
                  {opciones.map((opcion, i) => (
                    <li
                      key={opcion.nombre}
                      id={`${id}-opcion-${i}`}
                      role="option"
                      aria-selected={acorde?.nombre === opcion.nombre}
                      onPointerDown={(evento) => {
                        if (evento.pointerType === 'touch') opcionTactil.current = opcion
                      }}
                      onPointerCancel={() => { opcionTactil.current = null }}
                      onTouchEnd={(evento) => {
                        // El scroll nativo cancela el pointer. Un tap selecciona
                        // sin depender del click sintético ni enviarlo al fondo.
                        if (opcionTactil.current !== opcion) return
                        evento.preventDefault()
                        opcionTactil.current = null
                        seleccionar(opcion)
                      }}
                      onClick={() => seleccionar(opcion)}
                      className={`cursor-pointer rounded-md px-3 py-2 text-sm hover:bg-teal ${i === indice ? 'bg-teal text-butter' : 'text-butter-muted'}`}
                    >{cifrado(opcion.nombre)}</li>
                  ))}
                </ul>
                {opciones.length === 0 && <p role="status" className="px-3 py-2 text-sm text-butter-muted">{tr('No hay resultados.')}</p>}
              </div>
            )}
          </div>
        </div>
        {esBajo && <>
          <label className="grid gap-1 text-xs text-butter-muted">{tr('Voces')}
            <select className="campo-control" value={voces} onChange={e => cambiarFiltro(setVoces, e.target.value)}>
              <option value="auto">{tr('Automático')}</option>
              {[2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
              <option value="1">{tr('Tónica individual')}</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs text-butter-muted">{tr('Grupo de cuerdas')}
            <select className="campo-control" value={grupo} onChange={e => cambiarFiltro(setGrupo, e.target.value)}>
              <option value="auto">{tr('Todas las cuerdas')}</option>
              {adaptador.diapason.cuerdas.slice(0, -2).map(({ cuerda }) =>
                <option key={cuerda} value={String(cuerda + 1) + '-' + (cuerda + 3)}>{cuerda + 1}–{cuerda + 3}</option>)}
              {adaptador.diapason.cuerdas.length === 5 && <><option value="1-4">1–4</option><option value="2-5">2–5</option></>}
            </select>
          </label>
        </>}
        {!esBajo && !trompeta && <>
        <div className="grid gap-1 pt-5">
          <Interruptor etiqueta={tr('ACORDE COMPLETO')} activo={completo} onChange={() => cambiarFiltro(setCompleto, !completo)} className="w-full whitespace-nowrap" />
          <Interruptor etiqueta={tr('BAJO')} activo={bajoActivo} disabled={completo || Boolean(interpretado?.bajo)} onChange={() => cambiarFiltro(setBajo, !bajo)} className="w-full" />
        </div>
        <Selector className="col-span-2 lg:col-span-1" titulo={tr('CUERDAS')} disabled={completo}
          opciones={adaptador.grupos}
          valor={cuerdas} onChange={(valor) => cambiarFiltro(setCuerdas, valor)} />
        <Selector className="col-span-2 lg:col-span-1" columnas="grid-cols-4 lg:grid-cols-2" titulo={tr('ZONA')} opciones={adaptador.zonas} valor={zona} onChange={(valor) => cambiarFiltro(setZona, valor)} />
        </>}
      </fieldset>

      <div className="rounded-lg border border-borde bg-fondo/40 p-3 sm:p-5">
        {arpegio && <TrompetaDiagrama datos={arpegio} original={arpegio} vistaGrafico={vistaTrompeta} onVistaGrafico={setVistaTrompeta} />}
        {!trompeta && nombrePropuesta && <div className="text-center">
          <h3 className="tarjeta-nombre">{cifrado(nombrePropuesta)}</h3>
          <p className="text-xs text-butter-muted">{instrumentoBreve({ contexto })}</p>
        </div>}
        {!trompeta && <div ref={diapasón} className="overflow-x-auto pb-2 pt-3" tabIndex={0} role="region" aria-label={tr('Diapasón de la propuesta')}>
          <Diapason diapason={adaptador.diapason} cantidadTrastes={esBajo ? adaptador.diapason.completos : undefined}
            etiqueta={interpretado ? tr('Diapasón de {{v0}}', { v0: cifrado(interpretado.nombre) }) : esBajo ? tr(instrumentos[contexto.instrumento].nombre) : completo ? tr('Diapasón para acordes completos') : tr('Diapasón para posiciones de tres y cuatro cuerdas')}
            obtenerMarcador={(cuerda, traste) => {
              if (!propuesta) return null
              if (propuesta.bajo?.cuerda === cuerda && propuesta.bajo.traste === traste) return propuesta.bajo
              if (propuesta.opcional?.cuerda === cuerda && propuesta.opcional.traste === traste) return propuesta.opcional
              return propuesta.principal.find((nota) => nota.cuerda === cuerda && nota.traste === traste)
            }}
          />
        </div>}
        {arpegio && interpretado.bajo && <p className="text-center text-xs text-butter-muted">{tr('El arpegio parte de la fundamental.')}</p>}
        {propuesta && esBajo && !notaIndividual && <p className="text-center text-sm text-butter-muted">
          {[...propuesta.principal].reverse().map(n => cifrado(n.nota)).join(' · ')}
        </p>}
        {consulta.trim() && !interpretado && <p role="status" className="mt-2 text-center text-sm text-butter-muted">{tr('No se reconoce ese acorde. Revisá el nombre.')}</p>}
        {interpretado && !trompeta && !propuesta && <p role="status" className="mt-2 text-center text-sm text-butter-muted">{esBajo ? tr(motivoBajo) : completo ? tr('No hay posiciones para esta zona.') : tr('No hay posiciones con estos filtros.')}</p>}
        {propuesta && notaIndividual && <p className="mt-2 text-center text-xs text-butter-muted">{tr('La tónica individual se muestra como referencia.')}</p>}
        {propuesta?.opcional && <p className="mt-2 text-center text-xs text-butter-muted">{tr('Círculo sin relleno: tónica opcional.')}</p>}
        {propuesta?.omitidas?.length > 0 && <p className="mt-2 text-center text-xs text-butter-muted">{tr('Grados omitidos:')} {propuesta.omitidas.map(nota => `${cifrado(nota.nombre)} (${esBajo ? gradoOmitidoBajo(nota) : tr('intervalo', { count: nota.grado + 1, ordinal: true })})`).join(', ')}.</p>}
      </div>
      {errorGuardado && <p role="alert" className="mt-4 text-sm text-butter-muted">{errorGuardado}</p>}
      {trompeta ? <div className="mt-4 flex justify-end">
        <button type="button" className="boton-funcion rounded-lg bg-teal px-4 text-sm"
          disabled={!arpegio || guardando || !onArpegio}
          onClick={() => onArpegio(arpegio, vistaTrompeta)}>{tr('Agregar arpegio')}</button>
      </div> : <div className="mt-4 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-1 sm:gap-2">
          <button type="button" disabled={guardando || !propuesta || posicion === 0} onClick={() => setPosicion((actual) => actual - 1)} aria-label={tr('Posición anterior')} className="rounded-lg border border-borde p-1.5 text-butter-muted hover:bg-fondo disabled:opacity-40 sm:p-2"><ChevronLeft size={20} /></button>
          <span aria-live="polite" aria-atomic="true" aria-label={tr('Posición {{v0}} de {{v1}}', { v0: propuesta ? posicion + 1 : 0, v1: propuestas.length })} className="min-w-10 text-center text-sm tabular-nums text-butter-muted sm:min-w-12">{propuesta ? posicion + 1 : 0} / {propuestas.length}</span>
          <button type="button" disabled={guardando || !propuesta || posicion === propuestas.length - 1} onClick={() => setPosicion((actual) => actual + 1)} aria-label={tr('Posición siguiente')} className="rounded-lg border border-borde p-1.5 text-butter-muted hover:bg-fondo disabled:opacity-40 sm:p-2"><ChevronRight size={20} /></button>
        </div>
        <div className="ml-auto flex gap-1 sm:gap-2">
          <button type="button" disabled={guardando || !propuesta || notaIndividual || !onEditar} onClick={() => onEditar(propuestaAEditable(interpretado, propuesta, contexto))} className="rounded-lg border border-borde px-2 py-2.5 text-xs text-butter-muted hover:bg-fondo disabled:opacity-40 sm:px-3">{tr('EDITAR')}</button>
          <button type="button" disabled={guardando || !propuesta || notaIndividual || !onElegir} onClick={() => onElegir(propuestaAEditable(interpretado, propuesta, contexto))} className="rounded-lg bg-teal px-2 py-2.5 text-xs text-butter hover:bg-green disabled:opacity-40 sm:px-4">{guardando ? tr('GUARDANDO…') : tr('AGREGAR')}</button>
        </div>
      </div>}
    </dialog>
  )
}
