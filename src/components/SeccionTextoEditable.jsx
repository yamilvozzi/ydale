import { tr } from '../i18n/index.js'
import { Pencil, Check, X } from 'lucide-react'
import BotonAccionEncabezado from './BotonAccionEncabezado'
import { useCampoEditable } from '../hooks/useCampoEditable'

export default function SeccionTextoEditable({
  temaId,
  campo,
  valor,
  onGuardado,
  titulo,
  placeholder = tr('Todavía no hay nada acá. Tocá el lápiz para cargarlo.'),
  fuenteMono = false,
  fuenteMonoSoloEditor = false,
  textoGrande = false,
  editorGrande = false,
  lineaUnica = false,
  columnas = false,
  claseLectura = '',
  serializarAlGuardar,
  bloqueado = false,
  onGuardandoChange,
}) {
  const {
    editando,
    borrador,
    setBorrador,
    guardando,
    empezarEdicion,
    cancelar,
    guardar,
  } = useCampoEditable({ temaId, campo, valor, onGuardado, serializarAlGuardar, bloqueado, onGuardandoChange })

  const claseTexto = [
    fuenteMono || (fuenteMonoSoloEditor && editando) ? 'font-mono' : 'font-sans',
    textoGrande ? 'text-2xl lg:text-xl leading-relaxed' : 'text-base leading-relaxed',
    'whitespace-pre-wrap',
    // Dos columnas en pantallas grandes: reduce el scroll vertical
    // en textos largos (p. ej. la letra completa de una canción).
    columnas && !editando ? 'lg:columns-2 lg:gap-10' : '',
  ].join(' ')

  // Altura mínima del textarea al editar: sin esto, en algunos layouts
  // (flex anidado sin altura fija en toda la cadena de ancestros) el
  // campo colapsaba a una sola línea visible. Los campos pensados para
  // contenido extenso comparten la misma altura cómoda de edición.
  const minAltura = editorGrande ? 'min-h-[58dvh]' : 'min-h-20'

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className={`columna-encabezado mb-3 flex items-center ${titulo ? 'justify-between' : 'justify-end'}`}>
        {titulo && (
          <h2 className="text-sm tracking-widest text-butter-muted uppercase">
            {titulo}
          </h2>
        )}

        {!editando ? (
          <BotonAccionEncabezado
            icono={Pencil}
            etiqueta={tr('Editar {{v0}}', { v0: titulo || tr('sección') })}
            onClick={empezarEdicion}
            disabled={bloqueado}
          />
        ) : (
          <div className="flex gap-1">
            <button
              onClick={cancelar}
              disabled={guardando || bloqueado}
              aria-label={tr('Cancelar')}
              className="boton-secundario p-2 transition-colors"
            >
              <X size={18} className="text-butter-muted" />
            </button>
            <button
              onClick={guardar}
              disabled={guardando || bloqueado}
              aria-label={tr('Guardar')}
              className="p-2 rounded-lg bg-teal hover:bg-green transition-colors disabled:opacity-50"
            >
              <Check size={18} className="text-butter" />
            </button>
          </div>
        )}
      </div>

      {editando ? (
        lineaUnica ? (
          <input
            autoFocus
            disabled={guardando || bloqueado}
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && guardar()}
            className={`${claseTexto} bg-superficie border border-borde rounded-lg p-3 text-butter placeholder-butter-muted focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal/30`}
          />
        ) : (
          <textarea
            autoFocus
            disabled={guardando || bloqueado}
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            className={`${claseTexto} flex-1 ${minAltura} bg-superficie border border-borde rounded-lg p-4 text-butter placeholder-butter-muted focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal/30`}
          />
        )
      ) : valor ? (
        <p className={`${claseTexto} text-butter ${claseLectura}`}>{valor}</p>
      ) : (
        <p className="text-butter-muted italic">{placeholder}</p>
      )}
    </div>
  )
}
