import { representacionDe } from '../lib/instrumentos/representacion'
import { tr } from '../i18n/index.js'
import { useEffect, useImperativeHandle, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Undo2 } from 'lucide-react'
import DiapasonEditableArpegio from './DiapasonEditableArpegio'
import DialogoPizarra, { botonPizarra, botonPrincipalPizarra } from './DialogoPizarra'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { cifradoArpegio, obtenerMarcadoresArpegio } from '../lib/arpegios'
import { claseDeNota } from '../lib/circuloQuintas'
import { ConflictoDigitacion } from '../lib/preferenciasDigitacion'

export default function EditorDigitacionesArpegio({ arpegio, tipo, salida, onSalir }) {
  const { formas, diapason, digitaciones } = representacionDe(arpegio)
  const {
    claveDigitacion, digitacionOriginal, acotarVentana, alternativasDigitacion, aparicionEditable,
    centrarVentana, longitudVentana, mismaDigitacion, posicionesEditables, recorridoSaltaCuerdas, sustituirPosicion,
  } = digitaciones
  const { calidad, tonica } = arpegio
  const { preferencias, estado, ocupado, actualizar, escribir } = usePreferenciasDigitaciones()
  const [patron, setPatron] = useState(formas[0].numero)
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
  const alcance = tr('El cambio se aplicará al patrón {{v0}} de todos los arpegios de tipo {{v1}}, en cualquier tonalidad, tanto en Pizarra como en Repertorio.', { v0: patron, v1: tipo.toLowerCase() })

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
      await escribir(calidad, patron, confirmacion.revision, restaurar ? undefined : digitacion, arpegio.contexto)
      limpiarEdicion()
      setConfirmacion(null)
      setMensaje(restaurar ? tr('Se recuperó la digitación original.') : tr('Digitación guardada y sincronizada.'))
    } catch (problema) {
      setError(problema instanceof ConflictoDigitacion
        ? hayCambios ? '' : tr('El patrón cambió en otro dispositivo. Revisá la versión guardada.')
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
    <div role="group" data-patron-editor aria-label={tr('Patrón para editar')} className="flex flex-wrap gap-1.5">
      {formas.map(({ numero, forma }) => {
        const personalizada = preferencias.has(claveDigitacion(calidad, numero))
        return <button key={numero} type="button" aria-pressed={patron === numero} disabled={ocupado}
          aria-label={forma
            ? tr('Patrón {{v0}} · Forma {{v1}}{{v2}}', { v0: numero, v1: forma, v2: personalizada ? tr(' · Personalizado') : '' })
            : tr('Posición {{v0}}', { v0: numero }) + (personalizada ? tr(' · Personalizado') : '')}
          className="boton-funcion boton-funcion-compacto escala-control relative min-h-11 w-11 rounded-lg text-xs"
          onClick={() => cambiarPatron(numero)}>
          {numero}
          {personalizada && <span aria-hidden="true" className="digitacion-patron-personalizado absolute top-1.5 right-1.5 size-1.5 rounded-full" />}
        </button>
      })}
    </div>
    </div>
    <div className="grid gap-2 rounded-lg border border-borde bg-fondo/40 px-2 pb-1 sm:px-4">
      <DiapasonEditableArpegio diapason={diapason} longitudVentana={longitudVentana} notas={obtenerMarcadoresArpegio(arpegio)} inicio={inicio} activos={activos}
        origen={origen} alternativas={alternativas} onSeleccionar={elegir} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde py-2">
        <button type="button" className={botonPizarra} aria-label={tr('Mostrar trastes más graves')} disabled={inicio === 0}
          onClick={() => setVentana(acotarVentana(inicio - 4))}><ChevronLeft size={16} aria-hidden="true" /></button>
        <span className="text-sm tabular-nums text-butter-muted">{tr('Trastes')} {inicio}–{inicio + longitudVentana - 1}</span>
        <button type="button" className={botonPizarra} aria-label={tr('Mostrar trastes más agudos')} disabled={acotarVentana(inicio + 1) === inicio}
          onClick={() => setVentana(acotarVentana(inicio + 4))}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
    <div className="grid gap-1 text-sm text-butter-muted">
      <p aria-live="polite">{origen ? alternativas.length
        ? tr('Elegí una posición con contorno claro. La nota conserva su altura y octava.')
        : tr('Esta nota no tiene otra posición disponible en esta digitación.')
        : tr('Seleccioná una nota para buscarla en otra cuerda.')}</p>
      {fuera && <button type="button" className={`${botonPizarra} justify-self-start`}
        onClick={() => setVentana(acotarVentana(fuera.traste - 4))}>{tr('Ver alternativa en el traste')} {fuera.traste}</button>}
      {recorridoSaltaCuerdas(digitacion) && <p>{tr('El recorrido ascendente vuelve a una cuerda más grave. Probá el cambio de cuerda antes de guardar.')}</p>}
      {desactualizada ? <div className="flex flex-wrap items-center gap-2">
        <p role="alert">{tr('Este patrón cambió en otro dispositivo.')}</p>
        <button type="button" className={botonPizarra} onClick={() => setConfirmacion({ tipo: 'cargar' })}>
          {tr('Cargar versión guardada')}
        </button>
      </div> : hayCambios && <p>{tr('Cambios sin guardar en el patrón')} {patron}.</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {error && <p role="alert" className="text-butter">{error}</p>}
    </div>
    {(estado === 'cargando' || estado === 'offline') && <p role="status" className="text-sm text-butter-muted">
      {estado === 'cargando' ? tr('Sincronizando digitaciones…') : tr('Sin conexión. Podés editar acá y guardar al reconectarte.')}
    </p>}
    {estado === 'error' && <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-sm text-butter-muted">{tr('No se pudieron sincronizar las digitaciones.')}</p>
      <button type="button" className={botonPizarra} onClick={actualizar}>{tr('Reintentar sincronización')}</button>
    </div>}
    <div className="flex flex-wrap justify-between gap-2 border-t border-borde pt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${botonPizarra} inline-flex items-center gap-2`} disabled={historial.length < 2 || ocupado}
          onClick={deshacer}><Undo2 size={16} aria-hidden="true" /> {tr('Deshacer')}</button>
        <button type="button" className={`${botonPizarra} inline-flex items-center gap-2`} disabled={!guardada || !puedeGuardar}
          onClick={pedirRestablecer}><RotateCcw size={16} aria-hidden="true" /> {tr('Restablecer original')}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={botonPizarra} disabled={ocupado} onClick={pedirSalida}>{tr('Volver al arpegio')}</button>
        <button type="button" className={botonPrincipalPizarra} disabled={!hayCambios || !puedeGuardar} onClick={pedirGuardar}>{tr('Guardar cambios')}</button>
      </div>
    </div>
    {confirmacion && <DialogoPizarra
      titulo={descartar ? tr('¿Descartar cambios?') : restaurar ? tr('Restablecer digitación original') : tr('Guardar digitación')}
      ocupado={ocupado} onCerrar={() => setConfirmacion(null)}>
      <p className="text-sm text-butter-muted">{descartar
        ? tr('El patrón {{v0}} tiene cambios sin guardar. Podés volver al editor para conservarlos.', { v0: patron })
        : alcance}</p>
      {restaurar && hayCambios && <p className="mt-2 text-sm text-butter-muted">{tr('También se descartarán los cambios pendientes de este patrón.')}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" className={botonPizarra} disabled={ocupado} onClick={() => setConfirmacion(null)}>
          {tr('Volver al editor')}
        </button>
        <button type="button" className={botonPrincipalPizarra} disabled={ocupado || (!descartar && !puedeGuardar)} onClick={confirmar}>
          {descartar ? tr('Descartar cambios') : restaurar ? tr('Confirmar restablecimiento') : tr('Confirmar guardado')}
        </button>
      </div>
    </DialogoPizarra>}
  </div>
}
