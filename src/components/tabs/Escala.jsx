import { cifrado } from '../../lib/notacion.js'
import { tr } from '../../i18n/index.js'
import { Plus } from 'lucide-react'
import { useContext, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import BotonAccionEncabezado from '../BotonAccionEncabezado'
import EditorEscalaModal from '../EditorEscalaModal'
import TarjetasOrdenables from '../TarjetasOrdenables'
import ConfirmarEliminacionModal from '../ConfirmarEliminacionModal'
import { useEscalas } from '../../hooks/useEscalas'
import { etiquetaTipo } from '../../lib/escalas'
import { ContextoVistasDiapasones } from '../../context/vistasDiapasones'

export default function Escala() {
  const { tema } = useOutletContext()
  const { limpiarVista } = useContext(ContextoVistasDiapasones)
  const { escalas, cargando, guardando, error, guardarEscala, eliminarEscala, reordenarEscalas } =
    useEscalas(tema.id)
  const [editor, setEditor] = useState(null)
  const [escalaAEliminar, setEscalaAEliminar] = useState(null)

  async function alGuardar(escala) {
    if (await guardarEscala(escala)) {
      if (editor.id && (editor.tonica !== escala.tonica || editor.tipo !== escala.tipo)) limpiarVista(editor.id)
      setEditor(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <div className="columna-encabezado flex justify-end">
          <BotonAccionEncabezado icono={Plus} etiqueta={tr('Agregar escala')} onClick={() => setEditor({})} disabled={guardando} />
        </div>

        {cargando ? (
          <p className="text-butter-muted">{tr('Cargando…')}</p>
        ) : error ? (
          <p className="rounded-lg border border-borde bg-superficie p-4 text-sm text-butter-muted">
            {tr('No se pudieron cargar las escalas. Revisá la conexión e intentá de nuevo.')}
          </p>
        ) : escalas.length > 0 ? (
          <TarjetasOrdenables
            tipo="escala"
            items={escalas}
            disabled={guardando}
            onReordenar={reordenarEscalas}
            onEditar={setEditor}
            onEliminar={setEscalaAEliminar}
          />
        ) : (
          <p className="text-sm italic text-butter-muted">{tr('Todavía no hay escalas cargadas.')}</p>
        )}
      </section>

      {escalaAEliminar && <ConfirmarEliminacionModal
        mensaje={tr('¿Eliminar la escala {{v0}} {{v1}}?', { v0: cifrado(escalaAEliminar.tonica), v1: tr(etiquetaTipo(escalaAEliminar.tipo)) })}
        onCancelar={() => setEscalaAEliminar(null)}
        onConfirmar={async () => {
          if (!await eliminarEscala(escalaAEliminar)) return false
          limpiarVista(escalaAEliminar.id)
          return true
        }}
      />}

      {editor && (
        <EditorEscalaModal
          key={editor.id ?? 'nueva'}
          escala={editor.id ? editor : null}
          onCerrar={() => setEditor(null)}
          onGuardar={alGuardar}
          guardando={guardando}
        />
      )}
    </div>
  )
}
