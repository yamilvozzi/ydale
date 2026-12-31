import { trompeta } from '../../lib/instrumentos/trompeta'
import { cifrado } from '../../lib/notacion.js'
import { tr } from '../../i18n/index.js'
import { Plus, WandSparkles } from 'lucide-react'
import { useContext, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import AcordesRepertorio from '../AcordesRepertorio'
import EditorAcordeModal from '../EditorAcordeModal'
import EditorArpegioModal from '../EditorArpegioModal'
import GeneradorAcordesModal from '../GeneradorAcordesModal'
import ConfirmarEliminacionModal from '../ConfirmarEliminacionModal'
import SeccionTextoEditable from '../SeccionTextoEditable'
import TarjetasOrdenables from '../TarjetasOrdenables'
import { ContextoVistasDiapasones } from '../../context/vistasDiapasones'
import { cifradoArpegio, normalizarArpegio } from '../../lib/arpegios'
import { notasActivas, guardarNotas, leerNotas } from '../../lib/notasConAcordes'
import { useCuenta } from '../../context/cuenta'
import { guardarNotasTema } from '../../lib/estructura'

export default function Notas() {
  const { cliente: supabase, activo } = useCuenta()
  const { tema, actualizarCampoLocal } = useOutletContext()
  const notas = leerNotas(notasActivas(tema))
  const { limpiarVista, confirmarVista } = useContext(ContextoVistasDiapasones)
  const arpegios = notas.arpegios ?? []
  const [editorArpegio, setEditorArpegio] = useState(null)
  const [arpegioAEliminar, setArpegioAEliminar] = useState(null)
  const [editor, setEditor] = useState(null)
  const [generadorAbierto, setGeneradorAbierto] = useState(false)
  const [acordeAEliminar, setAcordeAEliminar] = useState(null)
  const [guardandoAcorde, setGuardandoAcorde] = useState(false)
  const [guardandoTexto, setGuardandoTexto] = useState(false)
  const [modalBloque, setModalBloque] = useState(null)
  const [error, setError] = useState('')
  const envio = useRef(false)
  const ocupado = guardandoAcorde || guardandoTexto

  async function persistirNotas(datos, mostrarError = true, mensaje = tr('No se pudo guardar la organización de acordes.')) {
    if (ocupado || envio.current) return false
    envio.current = true
    setGuardandoAcorde(true)
    setError('')
    try {
      const campos = await guardarNotasTema(supabase, tema, datos)
      actualizarCampoLocal(campos.arreglo_v2 ? 'arreglo_v2' : 'notas', notasActivas(campos))
      if (campos.estructura) actualizarCampoLocal('estructura', campos.estructura)
      return true
    } catch {
      setError(tr('{{v0}} Revisá la conexión e intentá de nuevo.', { v0: mensaje }))
      if (mostrarError) alert(tr('No se pudo guardar el acorde. Revisá la conexión e intentá de nuevo.'))
      return false
    } finally {
      envio.current = false
      setGuardandoAcorde(false)
    }
  }

  const persistirAcordes = (acordes, mostrarError = true) => persistirNotas({ ...notas, acordes }, mostrarError)

  async function guardarAcorde(acorde) {
    const acordes = editor?.id && !editor.esNuevo
      ? notas.acordes.map((actual) => (actual.id === editor.id ? acorde : actual))
      : [...notas.acordes, acorde]

    if (await persistirAcordes(acordes)) setEditor(null)
  }

  async function eliminarAcorde(acorde) {
    const resultado = await persistirAcordes(notas.acordes.filter(actual => actual.id !== acorde.id), false)
    if (resultado) limpiarVista(acorde.id)
    return resultado
  }

  const persistirArpegios = (arpegios, mensaje) => persistirNotas({ ...notas, arpegios }, false, mensaje)

  async function guardarArpegio(datos, grafico) {
    const arpegio = normalizarArpegio({ ...datos, id: datos.id ?? globalThis.crypto.randomUUID() })
    const actualizados = datos.id ? arpegios.map(actual => actual.id === datos.id ? arpegio : actual) : [...arpegios, arpegio]
    if (await persistirArpegios(actualizados, tr('No se pudo guardar el arpegio.'))) {
      confirmarVista(arpegio, editorArpegio, grafico)
      setEditorArpegio(null)
    }
  }

  async function eliminarArpegio(arpegio) {
    const resultado = await persistirArpegios(arpegios.filter(actual => actual.id !== arpegio.id), tr('No se pudo eliminar el arpegio.'))
    if (resultado) limpiarVista(arpegio.id)
    return resultado
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <div role="group" aria-label={tr('Herramientas de acordes')} className="columna-encabezado mb-3 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => { setError(''); setEditorArpegio({}) }} disabled={ocupado}
            aria-label={activo === trompeta.id ? tr('Acorde / Arpegio') : tr('+ Arpegio')} className="boton-funcion flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
            <Plus size={17} /> {activo === trompeta.id ? tr('Acorde / Arpegio') : tr('Arpegio')}
          </button>
          <button type="button" onClick={() => setModalBloque({ tipo: 'crear' })} disabled={ocupado}
            className="boton-funcion flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
            <Plus size={17} /> {tr('Bloque')}
          </button>
          <button
            type="button"
            onClick={() => { setError(''); setGeneradorAbierto(true) }}
            disabled={ocupado}
            className="boton-funcion flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
          >
            <WandSparkles size={17} />
            {tr('Generador')}
          </button>
          {activo !== trompeta.id && <button
              type="button"
              onClick={() => setEditor({})}
              disabled={ocupado}
              className="boton-funcion flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
            >
              <Plus size={17} />
              {tr('Acorde')}
            </button>}
        </div>

        {error && <p role="alert" className="mb-3 text-sm text-butter-muted">{error}</p>}
        {arpegios.length > 0 && <div className="mb-4">
          <TarjetasOrdenables tipo="arpegio" items={arpegios} disabled={ocupado}
            onReordenar={ordenados => persistirArpegios(ordenados, tr('No se pudo guardar el orden de los arpegios.'))}
            onEditar={arpegio => { setError(''); setEditorArpegio(arpegio) }} onEliminar={setArpegioAEliminar} />
        </div>}
        <AcordesRepertorio notas={notas} disabled={ocupado} error={error}
          onGuardar={datos => persistirNotas(datos, false)} onEditar={setEditor} onEliminar={setAcordeAEliminar}
          modal={modalBloque} setModal={setModalBloque} />
      </section>

      <div className="border-t border-borde pt-5">
        <SeccionTextoEditable
          temaId={tema.id}
          campo={tema.arreglo_v2 ? 'arreglo_v2' : 'notas'}
          valor={notas.texto}
          onGuardado={(valor) => actualizarCampoLocal(tema.arreglo_v2 ? 'arreglo_v2' : 'notas', valor)}
          serializarAlGuardar={(texto) => guardarNotas({ ...notas, texto })}
          bloqueado={guardandoAcorde}
          onGuardandoChange={setGuardandoTexto}
          titulo={tr('Notas')}
          editorGrande
          columnas
          placeholder={tr('Entradas, finales, cambios, lo que vaya surgiendo en el ensayo.')}
        />
      </div>

      {acordeAEliminar && <ConfirmarEliminacionModal
        mensaje={tr('¿Eliminar el acorde {{v0}}?', { v0: cifrado(acordeAEliminar.nombre) || tr('sin nombre') })}
        onCancelar={() => setAcordeAEliminar(null)}
        onConfirmar={() => eliminarAcorde(acordeAEliminar)}
      />}

      {arpegioAEliminar && <ConfirmarEliminacionModal
        titulo={tr('¿Eliminar arpegio?')} mensaje={cifradoArpegio(arpegioAEliminar)}
        onCancelar={() => setArpegioAEliminar(null)} onConfirmar={() => eliminarArpegio(arpegioAEliminar)} />}

      {editorArpegio && <EditorArpegioModal key={editorArpegio.id ?? 'nuevo'} arpegio={editorArpegio}
        onCerrar={() => setEditorArpegio(null)} onGuardar={guardarArpegio}
        guardando={ocupado} errorGuardado={error} />}

      {generadorAbierto && <GeneradorAcordesModal
        onCerrar={() => setGeneradorAbierto(false)}
        guardando={ocupado} errorGuardado={error}
        onElegir={async (datos, grafico) => {
          const acorde = datos.id ? datos : { ...datos, id: globalThis.crypto.randomUUID() }
          if (await persistirAcordes([...notas.acordes, acorde])) {
            confirmarVista(acorde, null, grafico)
            setGeneradorAbierto(false)
          }
        }}
        onEditar={(acorde) => {
          setGeneradorAbierto(false)
          setEditor({ ...acorde, esNuevo: true })
        }}
      />}

      {editor && (
        <EditorAcordeModal
          key={editor.id ?? 'nuevo'}
          acorde={editor.id ? editor : null}
          onCerrar={() => setEditor(null)}
          onGuardar={guardarAcorde}
          guardando={guardandoAcorde}
        />
      )}
    </div>
  )
}
