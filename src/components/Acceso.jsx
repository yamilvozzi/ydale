import { leerActivo, guardarActivo } from '../lib/espacioTrabajo'
import { leerPerfil } from '../lib/perfil.js'
import { elegirNotacion } from '../lib/notacion.js'
import { elegirIdioma, tr } from '../i18n/index.js'
import { useLayoutEffect, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CuentaContext } from '../context/cuenta'
import { idSesionAcceso, leerEnlaceAcceso } from '../lib/accesoCorreo'
import { repositorioPizarras } from '../lib/proyectosPizarra'
import { RUTA_CALLBACK, rutaDespuesDeAcceso } from '../lib/rutasAcceso'
import { repositorioSetlists } from '../lib/setlists'
import { autenticacion, claveSesion, clienteDeCuenta } from '../lib/supabaseClient'
import PantallaAcceso, { botonAcceso, CargaAcceso, FormularioAcceso, MensajeAcceso } from './PantallaAcceso'

const claveRegreso = `${claveSesion}:regreso`
const claveRecuperacion = `${claveSesion}:recuperacion`
let intercambio
let secuencia = 0

function finalizarAcceso(codigo) {
  if (!codigo) return Promise.reject(new Error(tr('Enlace inválido')))
  intercambio ??= autenticacion.exchangeCodeForSession(codigo).then(({ error }) => {
    if (error) throw error
  }).finally(() => { intercambio = undefined })
  return intercambio
}

function leerRecuperacion() {
  try { return localStorage.getItem(claveRecuperacion) }
  catch { return null }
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

function ComprobarCuenta({ cuenta, usuario, children }) {
  const perfil = leerPerfil(usuario)
  const [seleccion, seleccionar] = useState(() => ({
    principal: perfil.principal, id: leerActivo(cuenta.espacio, perfil),
  }))
  const activo = seleccion.principal === perfil.principal && perfil.secundarios.includes(seleccion.id)
    ? seleccion.id : perfil.principal
  const cambiarInstrumento = id => {
    guardarActivo(cuenta.espacio, perfil.principal, id)
    seleccionar({ id, principal: perfil.principal })
  }
  useLayoutEffect(() => {
    if (seleccion.id !== activo || seleccion.principal !== perfil.principal) {
      guardarActivo(cuenta.espacio, perfil.principal, activo)
      seleccionar({ id: activo, principal: perfil.principal })
    }
  }, [activo, perfil.principal, cuenta.espacio, seleccion])
  useLayoutEffect(() => {
    document.documentElement.dataset.modo = perfil.apariencia
    try { localStorage.setItem('ydale:apariencia-acceso', perfil.apariencia) } catch { /* Sólo en memoria */ }
  }, [perfil.apariencia])
  const [preferencias, aplicar] = useState(null)
  useLayoutEffect(() => {
    elegirNotacion(perfil.notacion)
    elegirIdioma(perfil.idioma)
    aplicar(perfil.idioma + perfil.notacion)
  }, [perfil.idioma, perfil.notacion])

  async function guardarPerfil(cambios) {
    const actual = cuenta.accederSesion().user
    const anterior = actual.user_metadata?.perfilMusical
    const perfilMusical = { ...anterior, ...cambios, nombre: cambios.nombre.trim(), proyecto: cambios.proyecto.trim() }
    const { data, error } = await autenticacion.updateUser({ data: { perfilMusical } })
    if (error || data.user?.id !== actual.id) throw error ?? new Error(tr('La sesión cambió'))
  }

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

  if (!preferencias) return null
  if (typeof resultado === 'boolean') {
    return <CuentaContext.Provider value={{ ...cuenta, perfil, guardarPerfil, activo, cambiarInstrumento, propietarioLegado: resultado }}>{children}</CuentaContext.Provider>
  }
  if (resultado === null) return <CargaAcceso mensaje={tr('Abriendo {{aplicacion}}…')} />
  return <PantallaAcceso><div className="grid gap-3">
      <p role="alert" className="text-sm text-butter-muted">{tr('No se pudo comprobar el acceso a tus datos. Revisá la conexión e intentá de nuevo.')}</p>
      <button type="button" className={botonAcceso} onClick={() => { setResultado(null); setIntento(valor => valor + 1) }}>{tr('Reintentar')}</button>
      <button type="button" className="min-h-11 text-sm text-butter-muted underline"
        onClick={() => cuenta.cerrarSesion().catch(problema => setErrorSalida(problema.message))}>{tr('Cerrar sesión')}</button>
      {errorSalida && <p role="alert" className="text-sm text-butter-muted">{errorSalida}</p>}
  </div></PantallaAcceso>
}

function errorAcceso(error, modo) {
  switch (error?.code) {
    case 'invalid_credentials': return { error: true, mensaje: tr('Revisá el correo y la contraseña.') }
    case 'email_not_confirmed': return { error: true, reenviar: true, mensaje: tr('Confirmá tu correo antes de entrar.') }
    case 'weak_password': return { error: true, mensaje: tr('Elegí una contraseña más larga o difícil de adivinar.') }
    case 'same_password': return { error: true, mensaje: tr('La contraseña nueva debe ser distinta de la anterior.') }
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return { error: true, mensaje: tr('Hubo demasiados intentos. Esperá un momento y probá de nuevo.') }
    case 'signup_disabled':
    case 'email_provider_disabled': return { error: true, mensaje: tr('El acceso por correo no está disponible en este momento.') }
    case 'session_not_found': return { error: true, mensaje: tr('La sesión venció. Pedí otro enlace desde el acceso.') }
    default: return { error: true, mensaje: modo === 'nueva'
      ? tr('No se pudo guardar la contraseña. Probá de nuevo.')
      : tr('No se pudo completar la solicitud. Revisá la conexión e intentá de nuevo.') }
  }
}

export default function Acceso({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [estadoInicial] = useState(() => {
    const guardada = autenticacion && leerSesionGuardada()
    if (navigator.onLine === false) return estadoDeSesion(guardada)
    return undefined
  })
  const [estado, setEstado] = useState(estadoInicial)
  const [ocupado, setOcupado] = useState('')
  const [aviso, setAviso] = useState(null)
  const [modo, setModo] = useState('entrar')
  const [recuperacion, setRecuperacion] = useState(leerRecuperacion)
  const [contrasenaGuardada, setContrasenaGuardada] = useState(null)
  const vigente = useRef(estadoInicial)
  const enCallback = location.pathname === RUTA_CALLBACK
  const enlace = enCallback && leerEnlaceAcceso(location.search, location.hash)
  const codigo = enlace?.codigo
  const confirmacionCorreo = Boolean(enlace?.tokenHash)
  const sesionId = estado && idSesionAcceso(estado.sesion)
  const recuperando = Boolean(sesionId && recuperacion === sesionId)
  const callback = new URL(RUTA_CALLBACK, window.location.origin).href

  useEffect(() => {
    if (!autenticacion) return
    let montado = true
    function actualizarSesion(sesion) {
      vigente.current = estadoDeSesion(sesion, vigente.current)
      setEstado(vigente.current)
    }
    const { data: { subscription } } = autenticacion.onAuthStateChange((evento, sesion) => {
      if (evento === 'PASSWORD_RECOVERY') {
        const id = idSesionAcceso(sesion)
        if (id) {
          try { localStorage.setItem(claveRecuperacion, id) } catch { /* Continúa en esta pestaña. */ }
          setRecuperacion(id)
        }
      }
      const copia = evento === 'INITIAL_SESSION' && !sesion && navigator.onLine === false
      actualizarSesion(copia ? leerSesionGuardada() : sesion)
    })
    function sincronizarPestana(evento) {
      if (evento.storageArea !== localStorage) return
      if (evento.key === claveRecuperacion || evento.key === null) setRecuperacion(leerRecuperacion())
      if (evento.key === claveSesion || evento.key === null) actualizarSesion(leerSesionGuardada())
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

  const regresar = useCallback(() => {
    let destino = '/'
    try {
      destino = rutaDespuesDeAcceso(sessionStorage.getItem(claveRegreso))
      sessionStorage.removeItem(claveRegreso)
    } catch { /* El acceso terminó y puede continuar desde Inicio. */ }
    navigate(destino, { replace: true })
  }, [navigate])

  useEffect(() => {
    if (!enCallback || !autenticacion || confirmacionCorreo) return
    let montado = true
    finalizarAcceso(codigo).catch(() => {
      if (montado) setAviso({ error: true, mensaje: codigo
        ? tr('No se pudo completar el acceso. Si usaste un enlace por correo, abrilo en el mismo navegador o pedí otro.')
        : tr('El enlace ya no es válido o se canceló el acceso. Probá de nuevo.') })
    }).finally(() => {
      if (montado) regresar()
    })
    return () => { montado = false }
  }, [codigo, confirmacionCorreo, enCallback, regresar])

  useEffect(() => {
    function alVolver(evento) {
      if (evento.persisted) setOcupado(valor => valor === 'google' ? '' : valor)
    }
    window.addEventListener('pageshow', alVolver)
    return () => window.removeEventListener('pageshow', alVolver)
  }, [])

  const alcance = estado?.alcance
  const cuenta = useMemo(() => {
    if (!alcance) return null
    const accederSesion = () => {
      const actual = vigente.current
      if (actual?.alcance !== alcance || !sesionVigente(actual.sesion)) {
        throw new DOMException(tr('La sesión cambió'), 'AbortError')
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
          if (navigator.onLine !== false) throw new Error(tr('No se pudo cerrar la sesión. Probá de nuevo.'))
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
    if (ocupado) return
    if (navigator.onLine === false) {
      setAviso({ error: true, mensaje: tr('Conectate para continuar con Google.') })
      return
    }
    setOcupado('google')
    setAviso(null)
    try {
      sessionStorage.setItem(claveRegreso, rutaDespuesDeAcceso(location.pathname + location.search + location.hash))
      const { error } = await autenticacion.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: callback, queryParams: { prompt: 'select_account' } },
      })
      if (error) throw error
    } catch {
      setOcupado('')
      setAviso({ error: true, mensaje: tr('No se pudo abrir el acceso con Google. Revisá la conexión e intentá de nuevo.') })
    }
  }

  async function confirmarCorreo() {
    if (ocupado) return
    if (navigator.onLine === false) {
      setAviso({ error: true, mensaje: tr('Conectate para usar el enlace.') })
      return
    }
    setOcupado('enlace')
    try {
      const { data, error } = await autenticacion.verifyOtp({ token_hash: enlace.tokenHash, type: enlace.tipo })
      if (error) throw error
      if (!data.session) setAviso({ mensaje: tr('Correo confirmado. Ya podés iniciar sesión.') })
    } catch (error) {
      setAviso({ error: true, mensaje: error?.code === 'otp_expired'
        ? tr('El enlace venció o ya se usó. Podés pedir otro desde el acceso.')
        : tr('No se pudo verificar el enlace. Pedí uno nuevo desde el acceso.') })
    } finally {
      setOcupado('')
      regresar()
    }
  }

  function cambiarModo(destino) {
    setModo(destino)
    setAviso(null)
  }

  async function enviarCorreo(datos) {
    if (ocupado) return
    if (navigator.onLine === false) {
      setAviso({ error: true, mensaje: tr('Conectate para continuar.') })
      return
    }
    const accion = recuperando ? 'nueva' : modo
    setOcupado('formulario')
    setAviso(null)
    try {
      if (accion === 'entrar') {
        const { error } = await autenticacion.signInWithPassword(datos)
        if (error) throw error
      } else if (accion === 'nueva') {
        if (idSesionAcceso(vigente.current?.sesion) !== sesionId) {
          setAviso(errorAcceso({ code: 'session_not_found' }, accion))
          return
        }
        const { error } = await autenticacion.updateUser({ password: datos.password })
        if (error) throw error
        setContrasenaGuardada(sesionId)
      } else {
        const opciones = { emailRedirectTo: callback }
        const { error } = accion === 'registro'
          ? await autenticacion.signUp({ ...datos, options: opciones })
          : accion === 'reenviar'
            ? await autenticacion.resend({ type: 'signup', email: datos.email, options: opciones })
            : await autenticacion.resetPasswordForEmail(datos.email, { redirectTo: callback })
        if (error && !['user_already_exists', 'email_exists', 'user_not_found'].includes(error.code)) throw error
        setAviso({ mensaje: accion === 'recuperar'
          ? tr('Si el correo está registrado, vas a recibir un enlace para cambiar tu contraseña. Revisá también el correo no deseado.')
          : tr('Revisá tu correo para confirmar la cuenta. Si ya la confirmaste, podés iniciar sesión.') })
      }
    } catch (error) {
      setAviso(errorAcceso(error, accion))
    } finally {
      setOcupado('')
    }
  }

  function completarRecuperacion() {
    try { if (leerRecuperacion() === sesionId) localStorage.removeItem(claveRecuperacion) } catch { /* Continúa en esta pestaña. */ }
    setRecuperacion(null)
    setContrasenaGuardada(null)
    cambiarModo('entrar')
  }

  async function cancelarRecuperacion() {
    setOcupado('salir')
    try { await cuenta.cerrarSesion(); completarRecuperacion() }
    catch (error) { setAviso({ error: true, mensaje: error.message }) }
    finally { setOcupado('') }
  }

  if (cuenta && !enCallback && !recuperando) return <ComprobarCuenta key={cuenta.clave} cuenta={cuenta} usuario={estado.sesion.user}>{children}</ComprobarCuenta>
  if (autenticacion && !confirmacionCorreo && (enCallback || estado === undefined)) {
    return <CargaAcceso mensaje={tr('Comprobando la sesión…')} />
  }
  return <PantallaAcceso>
    {!autenticacion ? <MensajeAcceso aviso={{ error: true, mensaje: tr('Falta configurar la conexión de {{aplicacion}}.') }} />
      : confirmacionCorreo ? <div className="grid gap-4">
        <h1 className="text-2xl">{enlace.tipo === 'recovery' ? tr('Recuperar contraseña') : tr('Confirmar correo')}</h1>
        <MensajeAcceso aviso={aviso} />
        <button type="button" className={botonAcceso} disabled={Boolean(ocupado)} onClick={confirmarCorreo}>
          {ocupado ? tr('Verificando…') : enlace.tipo === 'recovery' ? tr('Continuar') : tr('Confirmar correo')}
        </button>
      </div>
        : recuperando && contrasenaGuardada === sesionId ? <div className="grid gap-4">
            <h1 className="text-2xl">{tr('Contraseña actualizada')}</h1>
            <button type="button" className={botonAcceso} onClick={completarRecuperacion}>{tr('Entrar a {{aplicacion}}')}</button>
          </div>
            : <FormularioAcceso key={recuperando ? sesionId : 'acceso'} modo={recuperando ? 'nueva' : modo}
              cambiarModo={cambiarModo} enviar={enviarCorreo} google={entrar} ocupado={ocupado} aviso={aviso} cancelar={cancelarRecuperacion} />}
  </PantallaAcceso>
}
