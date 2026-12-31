import { tr } from '../i18n/index.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronLeft, Pencil, Plus } from 'lucide-react'
import { useSetlists } from '../hooks/useSetlists'
import { useCuenta } from '../context/cuenta'
import { fechaSetlist, mensajeErrorSetlists } from '../lib/setlists'
import CancionesSetlist from '../components/CancionesSetlist'
import AgregarCancionesSetlist from '../components/AgregarCancionesSetlist'
import BotonAccionEncabezado, { BotonExportarPDF } from '../components/BotonAccionEncabezado'
import ModalExportarPDF from '../components/ModalExportarPDF'

export default function Setlist() {
  const { setlists: setlistsDB } = useCuenta()
  const { id } = useParams()
  const location = useLocation()
  const navegar = useNavigate()
  const { datos: setlist, setDatos, cargando, error, recargar } = useSetlists(id)
  // Incluso después de crear se abre en lectura. El selector inicial sólo agrega.
  const [edicion, setEdicion] = useState(false)
  const [selector, setSelector] = useState(Boolean(location.state?.agregarCanciones))
  const [pendientes, setPendientes] = useState(null)
  const [errorGuardado, setErrorGuardado] = useState('')
  const [conflicto, setConflicto] = useState(false)
  const [exportar, setExportar] = useState(false)
  const bloqueo = useRef(false)
  const scrollRestaurado = useRef(false)

  useEffect(() => {
    if (location.state?.agregarCanciones) {
      const { agregarCanciones: _inicial, ...estado } = location.state
      navegar(location.pathname, { replace: true, state: estado })
    }
  }, [location.pathname, location.state, navegar])

  useLayoutEffect(() => {
    if (!cargando && setlist && !scrollRestaurado.current) {
      const scroll = location.state?.setlistId === id ? location.state.setlistScroll : 0
      window.scrollTo(0, Number.isFinite(scroll) ? scroll : 0)
      scrollRestaurado.current = true
    }
  }, [cargando, setlist, id, location.state])

  // Mientras se guarda no se debe cerrar la página creyendo que ya terminó.
  useEffect(() => {
    if (!pendientes) return
    const salir = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', salir)
    return () => window.removeEventListener('beforeunload', salir)
  }, [pendientes])

  async function guardar(items) {
    if (bloqueo.current || conflicto) return false
    bloqueo.current = true
    setPendientes(items)
    setErrorGuardado('')
    try {
      const guardado = await setlistsDB.guardar(setlist, items)
      setDatos(guardado)
      return true
    } catch (error) {
      setErrorGuardado(mensajeErrorSetlists(error))
      // Una respuesta perdida puede haber confirmado el guardado: no reescribir
      // con una revisión vieja. Se exige releer tras cualquier fallo.
      setConflicto(true)
      return false
    } finally {
      bloqueo.current = false
      setPendientes(null)
    }
  }

  const ocupado = pendientes !== null
  const items = pendientes ?? setlist?.items ?? []
  const atras = <Link to="/setlists" onClick={e => { if (bloqueo.current) e.preventDefault() }} aria-disabled={ocupado} className="accion-plana inline-flex min-h-11 min-w-11 justify-center w-fit items-center gap-1 rounded-lg px-2 text-sm"><ChevronLeft size={20} /> <span className="sr-only sm:not-sr-only">{tr('ATRÁS')}</span></Link>
  return <main className="min-h-dvh flex flex-col px-4 sm:px-6 lg:px-8 pt-3 pb-8">
    {(cargando || error || !setlist) && atras}
    {cargando ? <p className="mt-8 text-center text-butter-muted">{tr('Cargando…')}</p>
      : error ? <div role="alert" className="mt-6 text-butter-muted"><p>{error}</p><button onClick={recargar} className="mt-3 min-h-11 rounded-lg border border-borde px-4">{tr('REINTENTAR')}</button></div>
        : !setlist ? <p className="mt-8 text-center text-butter-muted">{tr('No se encontró el setlist.')}</p>
          : <div className="mx-auto w-full max-w-3xl">
            <header className="cabecera-seccion cabecera-evento mb-4">
              {atras}
              <h1 className="min-w-0 wrap-anywhere text-center text-lg text-butter">{setlist.title}</h1>
              <div className="acciones-seccion">
                <BotonAccionEncabezado icono={edicion ? Check : Pencil} etiqueta={edicion ? tr('Terminar edición') : tr('Editar setlist')} disabled={ocupado} onClick={() => setEdicion(!edicion)} />
                <BotonExportarPDF disabled={ocupado || conflicto} onClick={() => setExportar(true)} />
              </div>
              <div className="col-span-3 min-w-0 text-center text-sm text-butter-muted">
                <p>{fechaSetlist(setlist.date)}</p>
                {setlist.place && <p className="break-words">{setlist.place}</p>}
              </div>
            </header>
            {errorGuardado && <div role="alert" className="mb-4 text-sm text-butter-muted"><p>{errorGuardado}</p>
              <button onClick={async () => { setSelector(false); setEdicion(false); setErrorGuardado(''); await recargar(); setConflicto(false) }} className="mt-2 min-h-11 rounded-lg border border-borde px-3 hover:bg-superficie">{tr('RECARGAR SETLIST')}</button>
            </div>}
            {edicion && <button type="button" disabled={ocupado || conflicto} onClick={() => setSelector(true)} className="boton-funcion mb-4 inline-flex w-fit items-center gap-2 rounded-lg px-4 py-2 text-sm"><Plus size={18} /> {tr('AGREGAR TEMAS')}</button>}
            <p role="status" className="mb-3 text-xs text-butter-muted">{ocupado ? tr('Guardando…') : edicion ? tr('Los cambios se guardan automáticamente.') : tr('cantidadTemas', { count: items.length })}</p>
            {items.length ? <CancionesSetlist items={items} setlistId={id} edicion={edicion} ocupado={ocupado || conflicto} onGuardar={guardar}
              onAbrir={e => {
                if (bloqueo.current) { e.preventDefault(); return }
                // El Link se renderizó antes del último scroll: actualizar el
                // estado del destino sin escribir contenido en almacenamiento.
                const destino = new URL(e.currentTarget.href)
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault()
                  navegar(destino.pathname + destino.search, { state: { setlistScroll: window.scrollY, setlistId: id } })
                }
              }} /> : <p className="mt-4 text-center text-butter-muted">{tr('Acá va el orden de los temas.')}</p>}
            {selector && <AgregarCancionesSetlist items={items} ocupado={ocupado} bloqueado={conflicto} error={errorGuardado} onCerrar={() => setSelector(false)}
              onAgregar={tema => guardar([...setlist.items, { id: crypto.randomUUID(), song_id: tema.id, nombre: tema.nombre, artista: tema.artista }])} />}
            {exportar && <ModalExportarPDF tipo="setlist" datos={setlist} onCerrar={() => setExportar(false)} />}
          </div>}
  </main>
}
