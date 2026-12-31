import { Sun, Moon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { idiomas } from '../i18n/index.js'
import { instrumentos } from '../lib/perfil.js'
import { representar } from '../lib/notacion.js'
import { useCuenta } from '../context/cuenta'
import DialogoPizarra, { botonPizarra, botonPrincipalPizarra } from './DialogoPizarra'

const campo = 'campo-control mt-1 w-full text-base'

export default function Configuracion({ onCerrar }) {
  const { t } = useTranslation()
  const { perfil, guardarPerfil } = useCuenta()
  const [datos, editar] = useState(perfil)
  const [ocupado, guardar] = useState(false)
  const [error, avisar] = useState(false)
  const cambiar = clave => evento => editar({ ...datos, [clave]: evento.target.value })
  const instrumento = instrumentos[datos.principal]
  const disponibles = Object.entries(instrumentos)
  const afinaciones = Object.entries(instrumento.afinaciones)

  async function enviar(evento) {
    evento.preventDefault()
    guardar(true)
    avisar(false)
    try {
      await guardarPerfil(datos)
      onCerrar()
    } catch {
      avisar(true)
      guardar(false)
    }
  }

  return <DialogoPizarra titulo={t('Configuración')} onCerrar={onCerrar} ocupado={ocupado} ancho="max-w-lg">
    <form onSubmit={enviar}>
      <fieldset disabled={ocupado} className="grid min-w-0 gap-4 text-sm text-butter-muted">
        <label>{t('Tu nombre')}<input className={campo} maxLength={80} value={datos.nombre} onChange={cambiar('nombre')} /></label>
        <label>{t('Banda o proyecto musical')}<input className={campo} maxLength={120} value={datos.proyecto} onChange={cambiar('proyecto')} /></label>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <label>{t('Idioma')}<select className={campo} value={datos.idioma} onChange={cambiar('idioma')}>
            {Object.entries(idiomas).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select></label>
          <label>{t('Notación musical')}<select className={campo} value={datos.notacion} onChange={cambiar('notacion')}>
            <option value="americana">{t('Americana (C, D, E)')}</option>
            <option value="latina">{t('Latina (Do, Re, Mi)')}</option>
          </select></label>
        </div>
        <fieldset className="min-w-0">
          <legend className="mb-1">{t('Apariencia')}</legend>
          <div className="opciones-modo">
            {[['claro', 'Claro', Sun], ['oscuro', 'Oscuro', Moon]].map(([modo, titulo, Icono]) =>
              <label key={modo}>
                <input type="radio" className="sr-only" name="apariencia" value={modo}
                  checked={datos.apariencia === modo} onChange={cambiar('apariencia')} />
                <Icono size={17} aria-hidden="true" />{t(titulo)}
              </label>)}
          </div>
        </fieldset>
        <div className="grid min-w-0 gap-3 border-t border-borde pt-4 sm:grid-cols-2">
          <label>{t('Instrumento principal')}<select disabled={disponibles.length === 1} className={campo}
            value={datos.principal} onChange={evento => editar({ ...datos, principal: evento.target.value,
              secundarios: datos.secundarios.filter(id => id !== evento.target.value) })}>
            {disponibles.map(([id, opcion]) => <option key={id} value={id}>{t(opcion.nombre)}</option>)}
          </select></label>
          <label>{t('Afinación predeterminada')}<select disabled={afinaciones.length === 1} className={campo}
            value={datos.afinaciones[datos.principal]} onChange={evento => editar({ ...datos,
              afinaciones: { ...datos.afinaciones, [datos.principal]: evento.target.value } })}>
            {afinaciones.map(([id, notas]) => <option key={id} value={id}>
              {notas.map(nota => representar(nota, datos.notacion)).join(' · ')}
            </option>)}
          </select></label>
        </div>
        {disponibles.length > 1 && <fieldset className="min-w-0 border-t border-borde pt-1">
          <legend className="pr-2">{t('Instrumentos secundarios')}</legend>
          {disponibles.filter(([id]) => id !== datos.principal).map(([id, opcion]) =>
            <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-butter">
              <input type="checkbox" className="size-4" checked={datos.secundarios.includes(id)}
                onChange={evento => editar({ ...datos, secundarios: evento.target.checked
                  ? [...datos.secundarios, id] : datos.secundarios.filter(actual => actual !== id) })} />
              {t(opcion.nombre)}
            </label>)}
        </fieldset>}
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm">{t('No se pudo guardar. Revisá la conexión e intentá de nuevo.')}</p>}
      <footer className="mt-5 flex justify-end gap-2">
        <button type="button" disabled={ocupado} className={botonPizarra} onClick={onCerrar}>{t('Cancelar')}</button>
        <button disabled={ocupado} className={botonPrincipalPizarra}>{t(ocupado ? 'Guardando…' : 'Guardar')}</button>
      </footer>
    </form>
  </DialogoPizarra>
}
