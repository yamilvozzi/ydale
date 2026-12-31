import { tr } from '../i18n/index.js'
import { useParams, useLocation, Link, NavLink, Outlet } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { BotonExportarPDF } from '../components/BotonAccionEncabezado'
import ModalExportarPDF from '../components/ModalExportarPDF'
import { useTema } from '../hooks/useTema'
import { useVistasDiapasones } from '../hooks/useVistasDiapasones'
import { ContextoVistasDiapasones } from '../context/vistasDiapasones'
import { origenTema } from '../lib/navegacionTema'

const SECCIONES = [
  { ruta: 'letra', etiqueta: 'Letra' },
  { ruta: 'estructura', etiqueta: 'Estructura' },
  { ruta: 'escala', etiqueta: 'Escala' },
  { ruta: 'notas', etiqueta: 'Acordes' },
  { ruta: 'percusion', etiqueta: 'Percusión' },
]

export default function Tema() {
  const { id } = useParams()
  return <TemaAbierto key={id} id={id} />
}

function TemaAbierto({ id }) {
  const location = useLocation()
  const origen = origenTema(location.search)
  const { tema, cargando, actualizarCampoLocal } = useTema(id)
  const [exportar, setExportar] = useState(false)
  const vistasDiapasones = useVistasDiapasones('tema:' + id)

  if (cargando) {
    return <div className="min-h-dvh flex items-center justify-center text-butter-muted">{tr('Cargando…')}</div>
  }

  if (!tema) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 text-butter-muted">
        <p>{tr('No se encontró el tema.')}</p>
        <Link to={origen.ruta} state={location.state} className="text-butter underline underline-offset-4">{origen.etiqueta}</Link>
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Sólo la cabecera limita su ancho; el contenido musical es independiente. */}
      <header className="px-4 sm:px-6 lg:px-8 pt-3">
        <div className="columna-encabezado">
          <div className="tema-identidad">
            <Link
              to={origen.ruta}
              state={location.state}
              aria-label={origen.etiqueta}
              className="accion-plana inline-flex min-h-11 min-w-11 w-fit items-center gap-1 px-2 rounded-lg text-sm"
            >
              <ChevronLeft size={22} />
              <span className="hidden sm:inline">{tr('ATRÁS')}</span>
            </Link>
            <div className="min-w-0 text-center">
              <h1 className="text-lg break-words text-butter">{tema.nombre}</h1>
              {tema.artista && (
                <p className="text-sm text-butter-muted break-words">{tema.artista}</p>
              )}
            </div>
            <div className="flex justify-end"><BotonExportarPDF onClick={() => setExportar(true)} /></div>
          </div>

          <nav aria-label={tr('Secciones del tema')} className="tema-pestanas mt-1 border-b border-borde">
            {SECCIONES.map((s) => (
              <NavLink
                key={s.ruta}
                to={{ pathname: s.ruta, search: origen.search }}
                state={location.state}
                className="pestana-tema text-center px-2 py-2 text-sm sm:px-3 sm:text-base whitespace-nowrap rounded-t-lg transition-colors"
              >
                {tr(s.etiqueta)}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="tema-contenido w-full flex flex-col flex-1 p-4 sm:p-6 lg:px-8 min-h-0">
        <ContextoVistasDiapasones.Provider value={vistasDiapasones}>
          <Outlet context={{ tema, actualizarCampoLocal }} />
        </ContextoVistasDiapasones.Provider>
      </main>
      {exportar && <ModalExportarPDF tipo="tema" datos={tema} vistasDiapasones={vistasDiapasones.vistas} onCerrar={() => setExportar(false)} />}
    </div>
  )
}
