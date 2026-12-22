import { useState } from 'react'
import { usePreferenciasDigitaciones } from '../context/preferenciasDigitaciones'
import { botonPizarra } from './DialogoPizarra'

const entrada = 'min-h-11 w-full rounded-lg border border-borde bg-fondo px-3 text-base text-butter'

export default function CuentaDigitaciones({ conCambios }) {
  const { usuario, estado, online, ocupado, iniciarSesion, cerrarSesion, actualizar } = usePreferenciasDigitaciones()
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function gestionar(accion) {
    setEnviando(true)
    setError('')
    try { await accion() }
    catch (problema) { setError(problema.message) }
    finally { setEnviando(false) }
  }

  function entrar(evento) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    gestionar(() => iniciarSesion(campos.get('correo'), campos.get('contrasena')))
  }

  return <div className="grid gap-2 rounded-lg border border-borde p-3 text-sm">
    {usuario ? <>
      <details>
        <summary className="cursor-pointer break-words text-butter-muted">Cuenta personal · {usuario.email}</summary>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={botonPizarra} disabled={!online || estado === 'cargando' || ocupado}
            onClick={actualizar}>Actualizar digitaciones</button>
          <button type="button" className={botonPizarra} disabled={enviando || ocupado || conCambios || !online}
            onClick={() => gestionar(cerrarSesion)}>Cerrar sesión personal</button>
        </div>
      </details>
      {estado === 'cargando' && <p role="status" className="text-butter-muted">Actualizando tus digitaciones…</p>}
      {estado === 'offline' && <p role="status" className="text-butter-muted">Sin conexión. Podés practicar con la última copia disponible. Para guardar o restablecer, reconectate.</p>}
      {estado === 'error' && <p role="alert" className="text-butter-muted">No se pudieron sincronizar las digitaciones. Se muestra la última copia disponible.</p>}
    </> : estado === 'sesion' ? <p role="status" className="text-butter-muted">Comprobando la sesión personal…</p> :
      <details>
        <summary className="cursor-pointer text-butter">Iniciar sesión para sincronizar tus digitaciones</summary>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={entrar}>
          <label className="grid min-w-0 flex-[1_1_10rem] gap-1">Correo
            <input name="correo" type="email" autoComplete="username" className={entrada} required disabled={enviando} />
          </label>
          <label className="grid min-w-0 flex-[1_1_10rem] gap-1">Contraseña
            <input name="contrasena" type="password" autoComplete="current-password" className={entrada} required disabled={enviando} />
          </label>
          <button type="submit" className={botonPizarra} disabled={enviando || !online}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
          {!online && <p className="w-full text-butter-muted">Conectate para iniciar sesión.</p>}
        </form>
      </details>}
    {error && <p role="alert" className="text-butter-muted">{error}</p>}
  </div>
}
