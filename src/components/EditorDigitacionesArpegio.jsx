import { useEffect, useImperativeHandle, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Undo2 } from 'lucide-react'
import DiapasonEditableArpegio from './DiapasonEditableArpegio'
import DialogoPizarra, { botonPizarra, botonPrincipalPizarra } from './DialogoPizarra'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { cifradoArpegio, obtenerMarcadoresArpegio } from '../lib/arpegios'
import { FORMAS_CAGED } from '../lib/caged'
import { claveDigitacion, digitacionOriginal } from '../lib/cagedArpegios'
import { claseDeNota } from '../lib/circuloQuintas'
import { ConflictoDigitacion } from '../lib/preferenciasDigitacion'
import {
  acotarVentana, alternativasDigitacion, aparicionEditable, centrarVentana, longitudVentana, mismaDigitacion,
  posicionesEditables, recorridoSaltaCuerdas, sustituirPosicion,
} from '../lib/digitacionesArpegio'

export default function EditorDigitacionesArpegio({ arpegio, tipo, salida, onSalir }) {
  const { calidad, tonica } = arpegio
  const { preferencias, estado, ocupado, actualizar, escribir } = usePreferenciasDigitaciones()
  const [patron, setPatron] = useState(1)
  const [edicion, setEdicion] = useState(null)
  const [seleccion, setSeleccion] = useState(null)
  const [ventana, setVentana] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const guardada = preferencias.get(claveDigitacion(calidad, patron))
  const original = digitacionOriginal(calidad, patron)
  const base = guardada?.digitacion ?? original
  const historial = edicion?.historial ?? [base]
  const digitacion = historial.at(-1)
  const hayCambios = !mismaDigitacion(digitacion, historial[0])
  const traslado = edicion?.traslado ?? aparicionEditable(base, claseDeNota(tonica)).traslado
  const activos = posicionesEditables(digitacion, traslado)
  const inicio = ventana ?? centrarVentana(activos)
  const origen = seleccion?.traslado === traslado && activos.some(punto =>
    punto.fila === seleccion.punto.fila && punto.traste === seleccion.punto.traste) ? seleccion.punto : null
  const alternativas = origen ? alternativasDigitacion(digitacion, traslado, origen) : []
  const fuera = alternativas.find(punto => punto.traste < inicio || punto.traste >= inicio + longitudVentana)
  const revision = guardada?.revision ?? null
  const desactualizada = hayCambios && edicion.revision !== revision
  const puedeGuardar = estado === 'listo' && !ocupado && !desactualizada
  const alcance = `El cambio se aplicará al patrón ${patron} de todos los arpegios de tipo ${tipo.toLowerCase()}, en cualquier tonalidad, tanto en Pizarra como en Repertorio.`

  useEffect(() => { actualizar() }, [actualizar])

  function limpiarEdicion() {
    setEdicion(null)
    setSeleccion(null)
    setVentana(null)
    setError('')
    setMensaje('')
  }

  function pedirSalida() {
    if (ocupado || confirmacion) return
    if (hayCambios) setConfirmacion({ tipo: 'salir' })
    else onSalir()
  }
  useImperativeHandle(salida, () => ({ pedirSalida }))

  function cambiarPatron(numero) {
    if (numero === patron) return
    if (hayCambios) setConfirmacion({ tipo: 'patron', numero })
    else { limpiarEdicion(); setPatron(numero) }
  }

  function elegir(punto) {
    if (origen && punto.fila === origen.fila && punto.traste === origen.traste) {
      setSeleccion(null)
      return
    }
    if (origen) {
      const nueva = sustituirPosicion(digitacion, traslado, origen, punto)
      if (nueva !== digitacion) {
        setEdicion({ traslado, revision: edicion ? edicion.revision : revision,
          historial: [...historial, nueva] })
        setVentana(inicio)
        setSeleccion(null)
        setMensaje('')
        return
      }
    }
    setSeleccion({ traslado, punto })
  }

  function deshacer() {
    if (historial.length < 2) return
    setEdicion(historial.length === 2 ? null : { ...edicion, historial: historial.slice(0, -1) })
    setSeleccion(null)
    setMensaje('')
  }

  async function confirmar() {
    if (confirmacion.tipo === 'salir') { onSalir(); return }
    if (['patron', 'cargar'].includes(confirmacion.tipo)) {
      limpiarEdicion()
      if (confirmacion.tipo === 'patron') setPatron(confirmacion.numero)
      setConfirmacion(null)
      return
    }
    if (!puedeGuardar) return
    setError('')
    const restaurar = confirmacion.tipo === 'restablecer'
    try {
      await escribir(calidad, patron, confirmacion.revision, restaurar ? undefined : digitacion)
      limpiarEdicion()
      setConfirmacion(null)
      setMensaje(restaurar ? 'Se recuperó la digitación original.' : 'Digitación guardada y sincronizada.')
    } catch (problema) {
      setError(problema instanceof ConflictoDigitacion
        ? hayCambios ? '' : 'El patrón cambió en otro dispositivo. Revisá la versión guardada.'
        : problema.message)
      setConfirmacion(null)
    }
  }

  const restaurar = confirmacion?.tipo === 'restablecer'
  const descartar = ['salir', 'patron', 'cargar'].includes(confirmacion?.tipo)
  const pedirRestablecer = () => setConfirmacion({ tipo: 'restablecer', revision })
  const pedirGuardar = () => setConfirmacion({ tipo: mismaDigitacion(digitacion, original) ? 'restablecer' : 'guardar', revision })

  return <div className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <p className="text-sm text-butter-muted"><strong className="text-butter">{cifradoArpegio(arpegio)}</strong> · {tipo}</p>
    <div role="group" aria-label="Patrón para editar" className="flex flex-wrap gap-1.5">
      {FORMAS_CAGED.map(({ numero, forma }) => {
        const personalizada = preferencias.has(claveDigitacion(calidad, numero))
        return <button key={numero} type="button" aria-pressed={patron === numero} disabled={ocupado}
          aria-label={`Patrón ${numero} · Forma ${forma}${personalizada ? ' · Personalizado' : ''}`}
          className="boton-funcion boton-funcion-compacto escala-control relative min-h-11 w-11 rounded-lg text-xs"
          onClick={() => cambiarPatron(numero)}>
          {numero}
          {personalizada && <span aria-hidden="true" className="digitacion-patron-personalizado absolute top-1.5 right-1.5 size-1.5 rounded-full" />}
        </button>
      })}
    </div>
    </div>
    <div className="grid gap-2 rounded-lg border border-borde bg-fondo/40 px-2 pb-1 sm:px-4">
      <DiapasonEditableArpegio notas={obtenerMarcadoresArpegio(arpegio)} inicio={inicio} activos={activos}
        origen={origen} alternativas={alternativas} onSeleccionar={elegir} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde py-2">
        <button type="button" className={botonPizarra} aria-label="Mostrar trastes más graves" disabled={inicio === 0}
          onClick={() => setVentana(acotarVentana(inicio - 4))}><ChevronLeft size={16} aria-hidden="true" /></button>
        <span className="text-sm tabular-nums text-butter-muted">Trastes {inicio}–{inicio + longitudVentana - 1}</span>
        <button type="button" className={botonPizarra} aria-label="Mostrar trastes más agudos" disabled={acotarVentana(inicio + 1) === inicio}
          onClick={() => setVentana(acotarVentana(inicio + 4))}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
    <div className="grid gap-1 text-sm text-butter-muted">
      <p aria-live="polite">{origen ? alternativas.length
        ? 'Elegí una posición con contorno claro. La nota conserva su altura y octava.'
        : 'Esta nota no tiene otra posición disponible en esta digitación.'
        : 'Seleccioná una nota para buscarla en otra cuerda.'}</p>
      {fuera && <button type="button" className={`${botonPizarra} justify-self-start`}
        onClick={() => setVentana(acotarVentana(fuera.traste - 4))}>Ver alternativa en el traste {fuera.traste}</button>}
      {recorridoSaltaCuerdas(digitacion) && <p>El recorrido ascendente vuelve a una cuerda más grave. Probá el cambio de cuerda antes de guardar.</p>}
      {desactualizada ? <div className="flex flex-wrap items-center gap-2">
        <p role="alert">Este patrón cambió en otro dispositivo.</p>
        <button type="button" className={botonPizarra} onClick={() => setConfirmacion({ tipo: 'cargar' })}>
          Cargar versión guardada
        </button>
      </div> : hayCambios && <p>Cambios sin guardar en el patrón {patron}.</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {error && <p role="alert" className="text-butter">{error}</p>}
    </div>
    {(estado === 'cargando' || estado === 'offline') && <p role="status" className="text-sm text-butter-muted">
      {estado === 'cargando' ? 'Sincronizando digitaciones…' : 'Sin conexión. Podés editar acá y guardar al reconectarte.'}
    </p>}
    {estado === 'error' && <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-sm text-butter-muted">No se pudieron sincronizar las digitaciones.</p>
      <button type="button" className={botonPizarra} onClick={actualizar}>Reintentar sincronización</button>
    </div>}
    <div className="flex flex-wrap justify-between gap-2 border-t border-borde pt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${botonPizarra} inline-flex items-center gap-2`} disabled={historial.length < 2 || ocupado}
          onClick={deshacer}><Undo2 size={16} aria-hidden="true" /> Deshacer</button>
        <button type="button" className={`${botonPizarra} inline-flex items-center gap-2`} disabled={!guardada || !puedeGuardar}
          onClick={pedirRestablecer}><RotateCcw size={16} aria-hidden="true" /> Restablecer original</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={botonPizarra} disabled={ocupado} onClick={pedirSalida}>Volver al arpegio</button>
        <button type="button" className={botonPrincipalPizarra} disabled={!hayCambios || !puedeGuardar} onClick={pedirGuardar}>Guardar cambios</button>
      </div>
    </div>
    {confirmacion && <DialogoPizarra
      titulo={descartar ? '¿Descartar cambios?' : restaurar ? 'Restablecer digitación original' : 'Guardar digitación'}
      ocupado={ocupado} onCerrar={() => setConfirmacion(null)}>
      <p className="text-sm text-butter-muted">{descartar
        ? `El patrón ${patron} tiene cambios sin guardar. Podés volver al editor para conservarlos.`
        : alcance}</p>
      {restaurar && hayCambios && <p className="mt-2 text-sm text-butter-muted">También se descartarán los cambios pendientes de este patrón.</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" className={botonPizarra} disabled={ocupado} onClick={() => setConfirmacion(null)}>
          Volver al editor
        </button>
        <button type="button" className={botonPrincipalPizarra} disabled={ocupado || (!descartar && !puedeGuardar)} onClick={confirmar}>
          {descartar ? 'Descartar cambios' : restaurar ? 'Confirmar restablecimiento' : 'Confirmar guardado'}
        </button>
      </div>
    </DialogoPizarra>}
  </div>
}
