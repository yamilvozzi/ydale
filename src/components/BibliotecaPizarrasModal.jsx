import { region, tr } from '../i18n/index.js'
import { Search } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import ConfirmarEliminacionModal from './ConfirmarEliminacionModal'
import DialogoPizarra, { botonPizarra } from './DialogoPizarra'
import MenuSetlist from './MenuSetlist'
import ModalProyectoPizarra from './ModalProyectoPizarra'
import { useCuenta } from '../context/cuenta'
import { mensajeProyectoPizarra } from '../lib/proyectosPizarra'
import { fechaSetlist } from '../lib/setlists'

const fechaModificacion = () => new Intl.DateTimeFormat(region(), { dateStyle: 'short', timeStyle: 'short' })
const paraBuscar = texto => texto.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function BibliotecaPizarrasModal({ onCerrar, onAbrir, onRenombrar, onEliminar, onExportar }) {
  const { pizarras: pizarrasDB } = useCuenta()
  const [pizarras, setPizarras] = useState([])
  const [consulta, setConsulta] = useState('')
  const [cargando, setCargando] = useState(true)
  const [lectura, setLectura] = useState('')
  const [error, setError] = useState('')
  const [accion, setAccion] = useState(null)
  const solicitud = useRef(0)
  const bloqueo = useRef(false)

  const recargar = useCallback(async () => {
    const numero = ++solicitud.current
    setCargando(true)
    setError('')
    try {
      const datos = await pizarrasDB.listar()
      if (numero === solicitud.current) setPizarras(datos)
    } catch (error) {
      if (numero === solicitud.current) setError(mensajeProyectoPizarra(error))
    } finally {
      if (numero === solicitud.current) setCargando(false)
    }
  }, [pizarrasDB])

  useEffect(() => {
    recargar()
    // El contador invalida cualquier lectura pendiente al cerrar la biblioteca.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { solicitud.current++ }
  }, [recargar])

  async function ejecutarLectura(mensaje, ejecutar) {
    if (bloqueo.current) return
    bloqueo.current = true
    setLectura(mensaje)
    setError('')
    try {
      await ejecutar()
    } catch (error) {
      setError(mensajeProyectoPizarra(error))
    } finally {
      bloqueo.current = false
      setLectura('')
    }
  }

  function exportar(proyecto) {
    return ejecutarLectura(tr('Cargando pizarra para exportar…'), async () => {
      const { contenido: pizarra, ...proyectoGuardado } = await pizarrasDB.leer(proyecto.id)
      if (!pizarra.elementos.length) throw new Error(tr('La pizarra está vacía.'))
      onExportar({ pizarra, proyecto: proyectoGuardado })
    })
  }

  async function guardarFicha(ficha) {
    const { modo, proyecto } = accion
    if (modo === 'renombrar') {
      const nuevo = await pizarrasDB.renombrar(proyecto, ficha)
      onRenombrar(proyecto, nuevo)
    } else {
      await pizarrasDB.duplicar(proyecto, ficha)
    }
    await recargar()
  }

  const filtradas = pizarras.filter(proyecto => paraBuscar(proyecto.titulo).includes(paraBuscar(consulta)))
  const ocupado = cargando || Boolean(lectura)
  return <>
    <DialogoPizarra titulo={tr('Pizarras guardadas')} onCerrar={onCerrar} ocupado={Boolean(lectura)} amplio className="scheme-dark">
      <div className="relative mb-4">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-butter-muted" />
        <input type="search" value={consulta} onChange={e => setConsulta(e.target.value)} aria-label={tr('Buscar pizarra por título')} placeholder={tr('Buscar pizarra…')}
          className="min-h-11 w-full min-w-0 rounded-lg border border-borde bg-fondo py-2 pl-10 pr-3 text-base text-butter placeholder:text-butter-muted focus:border-teal focus:outline-none" />
      </div>
      {error && <div role="alert" className="mb-3 space-y-2 text-sm text-butter-muted">
        <p>{error}</p><button type="button" disabled={ocupado} onClick={recargar} className={botonPizarra}>{tr('Actualizar lista')}</button>
      </div>}
      {ocupado && <p role="status" className="py-2 text-sm text-butter-muted">{lectura || tr('Cargando pizarras…')}</p>}
      {!cargando && !error && !filtradas.length && <p role="status" className="py-2 text-sm text-butter-muted">{pizarras.length ? tr('No hay resultados.') : tr('Guardá una pizarra y la encontrás acá.')}</p>}
      <ul className="grid min-w-0 gap-2 sm:grid-cols-2" aria-label={tr('Biblioteca de pizarras')}>
        {filtradas.map(proyecto => <li key={proyecto.id} className="tarjeta-enlace flex min-w-0 items-start rounded-lg">
          <button type="button" disabled={ocupado} onClick={() => ejecutarLectura(tr('Abriendo pizarra…'), () => onAbrir(proyecto))}
            className="min-w-0 flex-1 rounded-lg p-3 text-left focus-visible:outline-2 focus-visible:outline-butter disabled:opacity-50">
            <span className="block break-words text-butter">{proyecto.titulo}</span>
            {proyecto.fecha && <span className="mt-1 block text-xs text-butter-muted">{fechaSetlist(proyecto.fecha)}</span>}
            <span className="mt-1 block text-xs text-butter-muted">{tr('Modificada el')} {fechaModificacion().format(new Date(proyecto.updated_at))}</span>
          </button>
          <MenuSetlist nombre={proyecto.titulo} disabled={ocupado} flotante acciones={[
            { texto: tr('Renombrar'), ejecutar: () => setAccion({ modo: 'renombrar', proyecto }) },
            { texto: tr('Duplicar'), ejecutar: () => setAccion({ modo: 'duplicar', proyecto }) },
            { texto: tr('Exportar PDF'), ejecutar: () => exportar(proyecto) },
            { texto: tr('Eliminar'), ejecutar: () => setAccion({ modo: 'eliminar', proyecto }) },
          ]} />
        </li>)}
      </ul>
    </DialogoPizarra>
    {accion?.modo === 'eliminar' && <ConfirmarEliminacionModal
      mensaje={tr('¿Eliminar «{{v0}}» de la biblioteca?', { v0: accion.proyecto.titulo })} destructiva
      onCancelar={() => setAccion(null)} onConfirmar={async () => {
        try {
          await pizarrasDB.eliminar(accion.proyecto)
          onEliminar(accion.proyecto.id)
          await recargar()
          return true
        } catch (error) {
          setError(mensajeProyectoPizarra(error))
          return false
        }
      }} />}
    {accion && accion.modo !== 'eliminar' && <ModalProyectoPizarra {...accion} onCerrar={() => setAccion(null)} onGuardarFicha={guardarFicha} />}
  </>
}
