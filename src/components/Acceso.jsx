import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CuentaContext } from '../context/cuenta'
import { repositorioPizarras } from '../lib/proyectosPizarra'
import { RUTA_CALLBACK, rutaDespuesDeAcceso } from '../lib/rutasAcceso'
import { repositorioSetlists } from '../lib/setlists'
import { autenticacion, claveSesion, clienteDeCuenta } from '../lib/supabaseClient'
import Logo from './Logo'

const claveRegreso = `${claveSesion}:regreso`
let intercambio
let secuencia = 0

function finalizarAcceso() {
  const parametros = new URLSearchParams(window.location.search)
  const codigo = parametros.get('code')
  if (!codigo || parametros.has('error')) return Promise.reject(new Error('No se completó el acceso con Google.'))
  intercambio ??= autenticacion.exchangeCodeForSession(codigo).then(({ error }) => {
    if (error) throw error
  }).finally(() => { intercambio = undefined })
  return intercambio
}

function sesionVigente(sesion) {
  return sesion?.user?.id && sesion.access_token && sesion.expires_at * 1000 > Date.now()
}

function leerSesionGuardada() {
  try { return JSON.parse(localStorage.getItem(claveSesion)) }
  catch { return null }
}

function estadoDeSesion(sesion, anterior) {
  if (!sesionVigente(sesion)) return null
  const id = sesion.user.id
  const alcance = anterior?.alcance.id === id ? anterior.alcance : { id, clave: ++secuencia }
  return { alcance, sesion }
}

function ComprobarCuenta({ cuenta, children }) {
  const [resultado, setResultado] = useState(null)
  const [intento, setIntento] = useState(0)
  const [errorSalida, setErrorSalida] = useState('')

  useEffect(() => {
    const control = new AbortController()
    const revalidar = async () => {
      try {
        const { data, error } = await cuenta.cliente.rpc('ydale_es_propietario_legado').abortSignal(control.signal)
        if (!control.signal.aborted) setResultado(error || typeof data !== 'boolean' ? 'error' : data)
      } catch {
        if (!control.signal.aborted) setResultado('error')
      }
    }
    revalidar()
    return () => control.abort()
  }, [cuenta, intento])

  if (typeof resultado === 'boolean') {
    return <CuentaContext.Provider value={{ ...cuenta, propietarioLegado: resultado }}>{children}</CuentaContext.Provider>
  }
  return <PantallaAcceso>
    {resultado === 'error' ? <>
      <p role="alert" className="text-sm text-butter-muted">No se pudo comprobar el acceso a tus datos. Revisá la conexión e intentá de nuevo.</p>
      <button type="button" className={boton} onClick={() => { setResultado(null); setIntento(valor => valor + 1) }}>Reintentar</button>
      <button type="button" className="min-h-11 text-sm text-butter-muted underline"
        onClick={() => cuenta.cerrarSesion().catch(problema => setErrorSalida(problema.message))}>Cerrar sesión</button>
      {errorSalida && <p role="alert" className="text-sm text-butter-muted">{errorSalida}</p>}
    </> : <p role="status" className="text-sm text-butter-muted">Abriendo YDALE…</p>}
  </PantallaAcceso>
}

const boton = 'boton-funcion min-h-11 rounded-lg px-6 py-3 text-sm focus-visible:outline-2 focus-visible:outline-butter'

function PantallaAcceso({ children }) {
  return <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-10 sm:px-6">
    <h1><Logo /></h1>
    <div className="grid w-full max-w-xs gap-3 text-center">{children}</div>
  </main>
}

export default function Acceso({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [estadoInicial] = useState(() => {
    const guardada = autenticacion && leerSesionGuardada()
    if (navigator.onLine === false) return estadoDeSesion(guardada)
    if (guardada && !sesionVigente(guardada)) return null
    return undefined
  })
  const [estado, setEstado] = useState(estadoInicial)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const vigente = useRef(estadoInicial)
  const enCallback = location.pathname === RUTA_CALLBACK

  useEffect(() => {
    if (!autenticacion) return
    let montado = true
    function actualizarSesion(sesion) {
      vigente.current = estadoDeSesion(sesion, vigente.current)
      setEstado(vigente.current)
    }
    const { data: { subscription } } = autenticacion.onAuthStateChange((evento, sesion) => {
      const copia = evento === 'INITIAL_SESSION' && !sesion && navigator.onLine === false
      actualizarSesion(copia ? leerSesionGuardada() : sesion)
    })
    function sincronizarPestana(evento) {
      if (evento.storageArea !== localStorage || (evento.key !== claveSesion && evento.key !== null)) return
      try { actualizarSesion(JSON.parse(evento.newValue)) } catch { actualizarSesion(null) }
    }
    async function recuperarConexion() {
      const anterior = vigente.current
      try {
        const { data, error } = await autenticacion.getSession()
        if (montado && vigente.current === anterior && !error) actualizarSesion(data.session)
      } catch { /* El SDK podrá renovar la sesión en la próxima comprobación. */ }
    }
    window.addEventListener('storage', sincronizarPestana)
    window.addEventListener('online', recuperarConexion)
    return () => {
      montado = false
      subscription.unsubscribe()
      window.removeEventListener('storage', sincronizarPestana)
      window.removeEventListener('online', recuperarConexion)
    }
  }, [])

  useEffect(() => {
    if (!estado) return
    const bloquearSiVencio = () => {
      if (vigente.current !== estado || sesionVigente(estado.sesion)) return
      vigente.current = null
      setEstado(null)
    }
    const temporizador = setTimeout(bloquearSiVencio, Math.max(0, estado.sesion.expires_at * 1000 - Date.now()))
    document.addEventListener('visibilitychange', bloquearSiVencio)
    return () => {
      clearTimeout(temporizador)
      document.removeEventListener('visibilitychange', bloquearSiVencio)
    }
  }, [estado])

  useEffect(() => {
    if (!enCallback || !autenticacion) return
    let montado = true
    finalizarAcceso().catch(() => {
      if (montado) setError('No se completó el acceso con Google. Probá de nuevo.')
    }).finally(() => {
      if (!montado) return
      let regreso = '/'
      try {
        regreso = rutaDespuesDeAcceso(sessionStorage.getItem(claveRegreso))
        sessionStorage.removeItem(claveRegreso)
      } catch { /* El acceso terminó y puede continuar desde Inicio. */ }
      navigate(regreso, { replace: true })
    })
    return () => { montado = false }
  }, [enCallback, navigate])

  const alcance = estado?.alcance
  const cuenta = useMemo(() => {
    if (!alcance) return null
    const accederSesion = () => {
      const actual = vigente.current
      if (actual?.alcance !== alcance || !sesionVigente(actual.sesion)) {
        throw new DOMException('La sesión cambió', 'AbortError')
      }
      return actual.sesion
    }
    const datos = clienteDeCuenta(alcance.id, accederSesion)
    return {
      ...datos, id: alcance.id, clave: alcance.clave, accederSesion, grafiasPizarra: { actuales: new Map() },
      pizarras: repositorioPizarras(datos.cliente),
      setlists: repositorioSetlists(datos.cliente),
      async cerrarSesion() {
        accederSesion()
        if (navigator.onLine !== false) {
          const { error } = await autenticacion.signOut({ scope: 'local' })
          if (!error || vigente.current?.alcance !== alcance) return
          if (navigator.onLine !== false) throw new Error('No se pudo cerrar la sesión. Probá de nuevo.')
        }
        // Sin red no se puede revocar el token en Supabase. Sacar la sesión
        // del almacenamiento evita una renovación antes del cierre local.
        const guardada = JSON.parse(localStorage.getItem(claveSesion))
        if (!guardada || guardada.user?.id === alcance.id) {
          localStorage.removeItem(claveSesion)
          localStorage.removeItem(`${claveSesion}-code-verifier`)
        }
        vigente.current = null
        setEstado(null)
      },
    }
  }, [alcance])

  async function entrar() {
    if (navigator.onLine === false) {
      setError('Conectate para continuar con Google.')
      return
    }
    setOcupado(true)
    setError('')
    try {
      sessionStorage.setItem(claveRegreso, rutaDespuesDeAcceso(location.pathname + location.search + location.hash))
      const { error } = await autenticacion.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: new URL(RUTA_CALLBACK, window.location.origin).href, queryParams: { prompt: 'select_account' } },
      })
      if (error) throw error
    } catch {
      setOcupado(false)
      setError('No se pudo abrir el acceso con Google. Revisá la conexión e intentá de nuevo.')
    }
  }

  if (cuenta && !enCallback) return <ComprobarCuenta key={cuenta.clave} cuenta={cuenta}>{children}</ComprobarCuenta>
  return <PantallaAcceso>
    {!autenticacion ? <p role="alert" className="text-sm text-butter-muted">Falta configurar la conexión de YDALE.</p>
      : (enCallback || estado === undefined) ? <p role="status" className="text-sm text-butter-muted">Comprobando la sesión…</p>
        : <button type="button" className={boton} disabled={ocupado} onClick={entrar}>{ocupado ? 'Abriendo Google…' : 'Continuar con Google'}</button>}
    {error && <p role="alert" className="text-sm text-butter-muted">{error}</p>}
  </PantallaAcceso>
}
