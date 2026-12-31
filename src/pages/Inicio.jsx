import { InstrumentoActivo } from '../components/Instrumento'
import { tr } from '../i18n/index.js'
import Configuracion from '../components/Configuracion'
import { Settings, LogOut, Guitar, NotebookPen, ListMusic, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import { useCuenta } from '../context/cuenta'

export default function Inicio() {
  const [configurando, configurar] = useState(false)
  const { cerrarSesion, perfil } = useCuenta()
  const [saliendo, setSaliendo] = useState(false)
  const [error, setError] = useState('')

  async function salir() {
    setSaliendo(true)
    setError('')
    try { await cerrarSesion() }
    catch (problema) { setError(problema.message); setSaliendo(false) }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pb-6 pt-3 sm:px-6 sm:pt-5">
      <div className="columna-encabezado border-b border-borde pb-3">
        <div className="flex items-center justify-end gap-2">
          <InstrumentoActivo />
          <button type="button" aria-label={tr('Configuración')} title={tr('Configuración')} onClick={() => configurar(true)}
            className="boton-funcion accion-inicio">
            <Settings aria-hidden="true" size={18} /><span className="hidden sm:inline">{tr('Configuración')}</span>
          </button>
          <button type="button" aria-label={tr('Cerrar sesión')} title={tr('Cerrar sesión')}
            className="boton-funcion accion-inicio text-butter-muted" onClick={salir} disabled={saliendo}>
            <LogOut aria-hidden="true" size={18} /><span className="hidden sm:inline">{saliendo ? tr('Cerrando sesión…') : tr('Cerrar sesión')}</span>
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-right text-sm text-butter-muted">{error}</p>}
      </div>
      <header className="mt-auto w-full max-w-2xl pt-8 text-center">
        <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{perfil.proyecto || <Logo />}</h1>
        {perfil.nombre && <p className="mt-2 break-words text-butter-muted">{perfil.nombre}</p>}
      </header>
      {configurando && <Configuracion onCerrar={() => configurar(false)} />}
      <nav aria-label={tr('Navegación principal')} className="mb-auto mt-8 grid w-full max-w-2xl gap-4 lg:max-w-4xl lg:grid-cols-3">
        {[
          { ruta: '/repertorio', nombre: tr('REPERTORIO'), Icono: Guitar },
          { ruta: '/pizarra', nombre: tr('PIZARRA MUSICAL'), Icono: NotebookPen },
          { ruta: '/setlists', nombre: 'SETLISTS', Icono: ListMusic },
        ].map(({ ruta, nombre, Icono }) => (
          <Link key={ruta} to={ruta} className="boton-funcion group flex items-center gap-4 rounded-xl px-5 py-6 sm:px-6 sm:py-8 focus-visible:outline-2 focus-visible:outline-butter">
            <Icono size={28} className="text-butter-muted group-hover:text-butter" />
            <span className="min-w-0 flex-1 break-words text-sm tracking-wide">{nombre}</span>
            <ChevronRight size={20} className="text-butter-muted" />
          </Link>
        ))}
      </nav>
    </main>
  )
}
