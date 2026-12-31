import { guardarVistas, leerVistas } from '../lib/espacioTrabajo'
import { trompeta } from '../lib/instrumentos/trompeta'
import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import { BookOpen, CircleDot, FolderOpen, Plus, Save, Timer, Trash2, WandSparkles } from 'lucide-react'
import { useState } from 'react'
import EncabezadoSeccion from '../components/EncabezadoSeccion'
import BotonAccionEncabezado, { BotonExportarPDF } from '../components/BotonAccionEncabezado'
import EditorEscalaModal from '../components/EditorEscalaModal'
import EditorArpegioModal from '../components/EditorArpegioModal'
import ContenidoPizarra from '../components/ContenidoPizarra'
import GeneradorAcordesModal from '../components/GeneradorAcordesModal'
import EditorAcordeModal from '../components/EditorAcordeModal'
import ConfirmarEliminacionModal from '../components/ConfirmarEliminacionModal'
import CirculoQuintasModal from '../components/CirculoQuintasModal'
import TapTempoModal from '../components/TapTempoModal'
import RepertorioPizarraModal from '../components/RepertorioPizarraModal'
import BibliotecaPizarrasModal from '../components/BibliotecaPizarrasModal'
import ModalProyectoPizarra from '../components/ModalProyectoPizarra'
import ModalExportarPDF from '../components/ModalExportarPDF'
import ModalBloqueMusical from '../components/ModalBloqueMusical'
import { tituloEscala } from '../lib/escalas'
import { tituloArpegio } from '../lib/arpegios'
import { tonicaEnarmonica } from '../lib/enarmoniaDiapason'
import { usePizarra } from '../hooks/usePizarra'
import { useCuenta } from '../context/cuenta'
import RecuperarPizarra from '../components/RecuperarPizarra'
import { useVistasDiapasones } from '../hooks/useVistasDiapasones'
import { ContextoVistasDiapasones } from '../context/vistasDiapasones'

const tituloEliminacion = { escala: '¿Eliminar escala?', arpegio: '¿Eliminar arpegio?', acorde: '¿Eliminar acorde?' }
function nombreElemento({ tipo, datos }) {
  if (tipo === 'escala') return tituloEscala(datos)
  if (tipo === 'arpegio') return tituloArpegio(datos)
  return cifrado(datos.nombre) || tr('Sin nombre')
}
const botonAgregar = 'boton-funcion flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-sm'

function comprobarCambioLocal(resultado) {
  if (!resultado) throw new Error(tr('No se pudo cambiar la pizarra en este dispositivo. Revisá el almacenamiento local.'))
}

export default function Pizarra() {
  const { pizarras: pizarrasDB, activo, espacio } = useCuenta()
  const pizarra = usePizarra()
  const { elementos, proyecto, pendiente, error, lecturaFallida, guardar, eliminar, vaciar, transponer, cargarTema, desplazamiento, reiniciarTransposicion } = pizarra
  const acordes = elementos.filter(({ tipo }) => tipo === 'acorde').map(({ datos }) => datos)
  const bloques = elementos.filter(({ tipo }) => tipo === 'bloque').map(({ datos }) => datos)
  const [editor, setEditor] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [circuloAbierto, setCirculoAbierto] = useState(false)
  const [tapAbierto, setTapAbierto] = useState(false)
  const [repertorioAbierto, setRepertorioAbierto] = useState(false)
  const [bibliotecaAbierta, setBibliotecaAbierta] = useState(false)
  const [modalProyecto, setModalProyecto] = useState(null)
  const [exportar, setExportar] = useState(null)
  const { vistas: vistasDiapasones, setVistas: setVistasDiapasones, actualizarVista, limpiarVista, confirmarVista } = useVistasDiapasones(proyecto ? 'pizarra:' + proyecto.id : 'borrador')

  async function guardarComo(ficha) {
    const nueva = await pizarrasDB.crear(ficha, pizarra.datos)
    const resultado = pizarra.confirmarGuardado(nueva)
    if (resultado) setVistasDiapasones(actual => actual, 'pizarra:' + nueva.id)
    return resultado
  }

  function desvincular(id) {
    pizarra.desvincularProyecto(id)
    if (proyecto?.id === id) setVistasDiapasones(actual => actual, 'borrador')
    guardarVistas(espacio, 'pizarra:' + id, new Map())
  }

  function exportarBiblioteca(datos) {
    const vistas = datos.proyecto.id === proyecto?.id ? vistasDiapasones : leerVistas(espacio, 'pizarra:' + datos.proyecto.id)
    setExportar({ ...datos, vistasDiapasones: vistas })
  }

  function transponerConVistas(accion) {
    const resultado = accion()
    if (!resultado || resultado === pizarra.datos) return
    setVistasDiapasones(actual => {
      const vistas = new Map(actual)
      const anteriores = new Map(elementos.map(({ datos }) => [datos.id, datos.tonica]))
      for (const { datos } of resultado.elementos) {
        const vista = vistas.get(datos.id)
        if (!vista || anteriores.get(datos.id) === datos.tonica) continue
        vistas.set(datos.id, {
          ...vista, grafico: undefined,
          preferenciaEnarmonica: tonicaEnarmonica(datos.tonica) ? vista.preferenciaEnarmonica : null,
        })
      }
      return vistas
    })
  }

  function alGuardar(tipo, datos, grafico) {
    const elemento = grafico && !datos.id ? { ...datos, id: globalThis.crypto.randomUUID() } : datos
    if (guardar(tipo, elemento)) {
      if (tipo === 'arpegio' || tipo === 'escala') confirmarVista(elemento, editor.datos, grafico)
      setEditor(null)
    }
  }

  function vaciarConVistas() {
    const resultado = vaciar()
    if (resultado) setVistasDiapasones(new Map(), 'borrador')
    return resultado
  }

  function eliminarElemento(id) {
    const resultado = eliminar(id)
    if (resultado) limpiarVista(id)
    return resultado
  }

  function pedirVaciado() {
    if (pendiente) setModalProyecto({ modo: 'pendientes', onContinuar: () => comprobarCambioLocal(vaciarConVistas()) })
    else setConfirmacion({ todo: true })
  }

  async function pedirApertura(destino) {
    async function abrir() {
      comprobarCambioLocal(pizarra.abrirProyecto(await pizarrasDB.leer(destino.id)))
      setBibliotecaAbierta(false)
    }
    if (pendiente) setModalProyecto({ modo: 'pendientes', onContinuar: abrir })
    else await abrir()
  }

  function cargarDesdeRepertorio(musica) {
    function cargar() {
      const resultado = cargarTema(musica)
      if (resultado) setVistasDiapasones(new Map(), 'borrador')
      return resultado
    }
    if (!pendiente) return cargar()
    setModalProyecto({ modo: 'pendientes', onContinuar: () => {
      comprobarCambioLocal(cargar())
      setRepertorioAbierto(false)
    } })
    return false
  }

  return (
    <main className="flex min-h-dvh w-full flex-col px-4 py-6 sm:px-6">
      <EncabezadoSeccion titulo={tr('PIZARRA')} compacto acciones={<>
        <BotonAccionEncabezado icono={FolderOpen} etiqueta={tr('Abrir pizarra')} onClick={() => setBibliotecaAbierta(true)} />
        <BotonAccionEncabezado icono={Save} etiqueta={tr('Guardar pizarra')} disabled={lecturaFallida || (!proyecto && !pendiente)} onClick={() => setModalProyecto({ modo: 'guardar' })} />
      </>} />
      <div className="pizarra-herramientas border-b border-butter-muted pb-3">
        <div role="group" aria-label={tr('Funciones de pizarra')} className="pizarra-funciones">
          <button type="button" disabled={lecturaFallida} onClick={() => setRepertorioAbierto(true)} className="boton-funcion flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs tracking-wide"><BookOpen size={17} /> {tr('REPERTORIO')}</button>
          <button type="button" disabled={lecturaFallida} onClick={() => setEditor({ tipo: 'escala' })} aria-label={tr('+ Escala')} className={botonAgregar}><Plus size={17} /> {tr('Escala')}</button>
          <button type="button" disabled={lecturaFallida} onClick={() => setEditor({ tipo: 'arpegio' })} aria-label={activo === trompeta.id ? tr('Acorde / Arpegio') : tr('+ Arpegio')} className={botonAgregar}><Plus size={17} /> {activo === trompeta.id ? tr('Acorde / Arpegio') : tr('Arpegio')}</button>
          <button type="button" disabled={lecturaFallida} onClick={() => setEditor({ tipo: 'bloque' })} aria-label={tr('+ Bloque')} className={botonAgregar}><Plus size={17} /> {tr('Bloque')}</button>
          {activo !== trompeta.id && <>
            <button type="button" disabled={lecturaFallida} onClick={() => setEditor({ tipo: 'acorde' })} aria-label={tr('+ Acorde')} className={botonAgregar}><Plus size={17} /> {tr('Acorde')}</button>
          </>}
          <button type="button" disabled={lecturaFallida} onClick={() => setEditor({ tipo: 'generador' })} className={botonAgregar}><WandSparkles size={17} /> {tr('Generador')}</button>
          <button type="button" onClick={() => setCirculoAbierto(true)} className={botonAgregar}><CircleDot size={17} /> {tr('Círculo de quintas')}</button>
          <button type="button" onClick={() => setTapAbierto(true)} className={botonAgregar}><Timer size={17} /> Tap Tempo</button>
        </div>
        <div className="pizarra-utilidades">
          <div role="group" aria-label={tr('Transposición global')} className="pizarra-transposicion">
            <button type="button" disabled={lecturaFallida || !elementos.length} onClick={() => transponerConVistas(() => transponer(-1))}
              aria-label={tr('Bajar toda la pizarra un semitono')} title={tr('Bajar todo un semitono')}
              className="boton-funcion min-w-11 rounded-lg px-2.5 text-base"
            >-1</button>
            <button type="button" disabled={lecturaFallida} onClick={() => transponerConVistas(reiniciarTransposicion)}
              aria-label={tr('Restablecer transposición a cero: desplazamiento actual {{v0}}{{v1}} semitonos', { v0: desplazamiento > 0 ? '+' : '', v1: desplazamiento })}
              title={tr('Restablecer transposición a 0')} className="boton-funcion min-w-11 rounded-lg px-2.5 text-sm tabular-nums"
            ><span aria-live="polite" aria-atomic="true">{desplazamiento > 0 ? '+' : ''}{desplazamiento}</span></button>
            <button type="button" disabled={lecturaFallida || !elementos.length} onClick={() => transponerConVistas(() => transponer(1))}
              aria-label={tr('Subir toda la pizarra un semitono')} title={tr('Subir todo un semitono')}
              className="boton-funcion min-w-11 rounded-lg px-2.5 text-base"
            >+1</button>
          </div>
          <div className="pizarra-vaciado">
            <button type="button" disabled={!elementos.length && !proyecto && !lecturaFallida && !desplazamiento} onClick={pedirVaciado} className="boton-funcion boton-funcion-destructiva flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-xs"><Trash2 size={16} /> {tr('VACIAR PIZARRA')}</button>
          </div>
        </div>
      </div>
      <div className="mt-3 flex min-w-0 flex-col gap-5">
      <RecuperarPizarra />
      {(proyecto || pendiente) && <div className="flex min-w-0 items-center justify-between gap-2">
        <p role="status" className="min-w-0 break-words text-sm text-butter-muted">
          {proyecto ? <>{proyecto.titulo}{pendiente ? tr(' · Cambios sin guardar') : tr(' · Guardada')}</> : tr('Borrador local · Cambios sin guardar')}
        </p>
        {elementos.length > 0 && <div className="shrink-0 self-start">
          <BotonExportarPDF onClick={() => setExportar({ pizarra: pizarra.datos, proyecto, vistasDiapasones })} />
        </div>}
      </div>}
      {error && !editor && !repertorioAbierto && <p role="alert" className="text-sm text-butter-muted">{error}</p>}
      {!elementos.length && !lecturaFallida && <p className="text-sm italic text-butter-muted">{tr('Pizarra vacía.')}</p>}
      <ContextoVistasDiapasones.Provider value={{ vistas: vistasDiapasones, actualizarVista }}>
        <ContenidoPizarra pizarra={pizarra} bloques={bloques} acordes={acordes}
          onEditar={(tipo, datos) => setEditor({ tipo, datos })}
          onEliminar={(tipo, datos) => setConfirmacion({ elemento: { tipo, datos } })} />
        {editor?.tipo === 'bloque' && <ModalBloqueMusical onGuardar={datos => guardar('bloque', datos)} onCerrar={() => setEditor(null)} error={error} />}
        {editor?.tipo === 'escala' && <EditorEscalaModal key={editor.datos?.id ?? 'nueva'} escala={editor.datos} onCerrar={() => setEditor(null)} onGuardar={(datos, grafico) => alGuardar('escala', datos, grafico)} errorGuardado={error} />}
        {editor?.tipo === 'arpegio' && <EditorArpegioModal arpegio={editor.datos} onCerrar={() => setEditor(null)} onGuardar={(datos, grafico) => alGuardar('arpegio', datos, grafico)} errorGuardado={error} />}
      </ContextoVistasDiapasones.Provider>
      {editor?.tipo === 'generador' && <GeneradorAcordesModal
        onCerrar={() => setEditor(null)}
        onElegir={(datos) => alGuardar('acorde', datos)}
        onArpegio={(datos, grafico) => alGuardar('arpegio', datos, grafico)}
        onEditar={(datos) => setEditor({ tipo: 'acorde', datos: { ...datos, esNuevo: true } })}
        errorGuardado={error}
      />}
      {editor?.tipo === 'acorde' && <EditorAcordeModal key={editor.datos?.id ?? 'nuevo'} acorde={editor.datos} onCerrar={() => setEditor(null)} onGuardar={(datos) => alGuardar('acorde', datos)} errorGuardado={error} />}
      {circuloAbierto && <CirculoQuintasModal onCerrar={() => setCirculoAbierto(false)} />}
      {tapAbierto && <TapTempoModal onCerrar={() => setTapAbierto(false)} />}
      {repertorioAbierto && <RepertorioPizarraModal onCerrar={() => setRepertorioAbierto(false)} onCargar={cargarDesdeRepertorio} contieneElementos={elementos.length > 0 && !pendiente} errorGuardado={error} />}
      {bibliotecaAbierta && <BibliotecaPizarrasModal onCerrar={() => setBibliotecaAbierta(false)} onAbrir={pedirApertura}
        onRenombrar={pizarra.renombrarProyecto} onEliminar={desvincular} onExportar={exportarBiblioteca} />}
      {modalProyecto && <ModalProyectoPizarra {...modalProyecto} proyecto={proyecto} onCerrar={() => setModalProyecto(null)}
        onGuardar={async () => pizarra.confirmarGuardado(await pizarrasDB.guardar(proyecto, pizarra.datos))}
        onGuardarFicha={guardarComo} />}
      {exportar && <ModalExportarPDF tipo="pizarra" datos={exportar} onCerrar={() => setExportar(null)} />}
      {confirmacion && <ConfirmarEliminacionModal
        preguntaComoTitulo={confirmacion.todo}
        titulo={confirmacion.todo ? undefined : tr(tituloEliminacion[confirmacion.elemento.tipo])}
        mensaje={confirmacion.todo ? tr('¿Vaciar toda la pizarra?') : nombreElemento(confirmacion.elemento)}
        etiquetaConfirmar={confirmacion.todo ? tr('VACIAR') : tr('ELIMINAR')}
        onCancelar={() => setConfirmacion(null)}
        onConfirmar={() => confirmacion.todo ? vaciarConVistas() : eliminarElemento(confirmacion.elemento.datos.id)}
      />}
      </div>
    </main>
  )
}
