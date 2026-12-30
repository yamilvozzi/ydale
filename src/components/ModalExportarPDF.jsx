import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import DialogoPizarra, { botonPizarra, botonPrincipalPizarra } from './DialogoPizarra'
import { useCuenta } from '../context/cuenta'
import { prepararMusicaTema } from '../lib/musicaRepertorio'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { abrirImpresionPDF, contenidoTemaPDF, imprimirPizarra, imprimirSetlist, imprimirTema, seccionesDisponiblesPDF, SECCIONES_PDF } from '../lib/impresionPDF'

export default function ModalExportarPDF({ tipo, datos, onCerrar, vistasDiapasones }) {
  const { cliente: supabase, setlists: setlistsDB } = useCuenta()
  const { preferencias } = usePreferenciasDigitaciones()
  const necesitaCarga = tipo === 'tema' || (tipo === 'setlist' && !datos.items)
  const [carga, setCarga] = useState({ cargando: necesitaCarga, escalas: [], setlist: null, error: '' })
  const [intento, setIntento] = useState(0)
  const [seleccion, setSeleccion] = useState(null)
  const [orientacion, setOrientacion] = useState(tipo === 'pizarra' ? 'apaisado' : 'vertical')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!necesitaCarga) return
    let vigente = true
    async function cargar() {
      try {
        if (tipo === 'setlist') {
          const setlist = await setlistsDB.leer(datos.id)
          if (!setlist) throw new Error(tr('Setlist no encontrado'))
          if (vigente) setCarga({ cargando: false, escalas: [], setlist, error: '' })
          return
        }
        const { data, error } = await supabase.from('escalas').select('id,tonica,tipo,orden,contexto').eq('tema_id', datos.id)
          .order('orden', { ascending: true }).order('created_at', { ascending: true })
        if (error || !Array.isArray(data)) throw new Error(tr('Escalas no disponibles'))
        const escalas = prepararMusicaTema(datos, data).escalas
        if (vigente) setCarga({ cargando: false, escalas, setlist: null, error: '' })
      } catch {
        if (vigente) setCarga({ cargando: false, escalas: [], setlist: null,
          error: tipo === 'tema' ? tr('No se pudo cargar la escala. Podés exportar las demás secciones.') : tr('No se pudieron cargar todos los temas del setlist.') })
      }
    }
    cargar()
    return () => { vigente = false }
  }, [datos, intento, necesitaCarga, tipo, setlistsDB, supabase])

  const contenido = tipo === 'tema' ? contenidoTemaPDF(datos, carga.escalas) : null
  const disponibles = contenido ? seccionesDisponiblesPDF(contenido) : null
  const inicial = disponibles && SECCIONES_PDF.find(([clave]) => disponibles[clave])?.[0]
  const marcadas = seleccion ?? (inicial ? [inicial] : [])
  const setlist = tipo === 'setlist' ? (carga.setlist ?? (datos.items ? datos : null)) : null
  const listo = tipo === 'tema' ? marcadas.some(clave => disponibles[clave]) : tipo === 'setlist' ? Boolean(setlist) : datos.pizarra.elementos.length > 0

  function abrir(e) {
    e.preventDefault()
    setError('')
    try {
      const html = tipo === 'tema' ? imprimirTema(contenido, marcadas, orientacion, vistasDiapasones, preferencias)
        : tipo === 'setlist' ? imprimirSetlist(setlist) :
          imprimirPizarra(datos.pizarra, datos.proyecto, orientacion, datos.vistasDiapasones, preferencias)
      abrirImpresionPDF(html)
      onCerrar()
    } catch (error) {
      setError(error.message || tr('No se pudo abrir la vista de impresión.'))
    }
  }

  return <DialogoPizarra titulo={tr('Exportar PDF')} onCerrar={onCerrar}>
    <form onSubmit={abrir} className="space-y-4">
      {contenido && <fieldset className="min-w-0 space-y-1">
        <legend className="mb-2 text-sm font-semibold">{tr('Contenido')}</legend>
        {SECCIONES_PDF.map(([clave, nombre]) => <label key={clave} className="flex min-h-9 items-center gap-2 text-sm has-disabled:text-butter-muted">
          <input type="checkbox" checked={disponibles[clave] && marcadas.includes(clave)} disabled={!disponibles[clave]}
            onChange={e => setSeleccion(e.target.checked ? [...marcadas, clave] : marcadas.filter(opcion => opcion !== clave))} className="size-4 shrink-0 accent-teal" />
          <span>{clave === 'letra' ? tr('Letra') : tr(nombre)}{!disponibles[clave] && <small className="ml-2">{' '}{clave === 'escala' && carga.cargando ? tr('Cargando…') : clave === 'estructura' && contenido.estructuraIncompatible ? tr('Formato incompatible') : clave === 'escala' && carga.error ? tr('No disponible') : tr('Sin contenido')}</small>}</span>
        </label>)}
      </fieldset>}
      {tipo !== 'setlist' && <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
        <legend className="mb-2 text-sm font-semibold">{tr('Orientación')}</legend>
        {['vertical', 'apaisado'].map(valor => <label key={valor} className="flex min-h-9 items-center gap-2 text-sm">
          <input type="radio" name="orientacion-pdf" value={valor} checked={orientacion === valor} onChange={() => setOrientacion(valor)} className="size-4 accent-teal" />
          A4 {tr(valor)}
        </label>)}
      </fieldset>}
      {tipo === 'setlist' && carga.cargando && <p role="status" className="text-sm text-butter-muted">{tr('Cargando temas…')}</p>}
      {carga.error && <div role="alert" className="space-y-2 text-sm text-butter-muted"><p>{carga.error}</p>
        <button type="button" className={botonPizarra} onClick={() => { setCarga(actual => ({ ...actual, cargando: true, error: '' })); setIntento(actual => actual + 1) }}>{tr('Reintentar')}</button>
      </div>}
      {error && <p role="alert" className="text-sm text-butter-muted">{error}</p>}
      <p className="text-sm text-butter-muted">{tr('En la próxima pantalla podés imprimir o guardar como PDF.')}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCerrar} className={botonPizarra}>{tr('Cancelar')}</button>
        <button type="submit" disabled={!listo} className={botonPrincipalPizarra}>{tr('Abrir vista de impresión')}</button>
      </div>
    </form>
  </DialogoPizarra>
}
