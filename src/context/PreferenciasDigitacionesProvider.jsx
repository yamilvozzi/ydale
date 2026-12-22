import { useCallback, useEffect, useRef, useState } from 'react'
import { claveDigitacion } from '../lib/cagedArpegios'
import { preferenciasValidas, repositorioDigitaciones } from '../lib/preferenciasDigitacion'
import { espacioDigitaciones, supabaseDigitaciones } from '../lib/supabaseClient'
import { PreferenciasDigitacionesContext } from './preferenciasDigitaciones'

const repositorio = repositorioDigitaciones(supabaseDigitaciones)
const VACIAS = new Map()
const claveCache = id => `${espacioDigitaciones}:cache:${id}`

function leerCache(id) {
  try { return preferenciasValidas(JSON.parse(localStorage.getItem(claveCache(id))), id) }
  catch { return VACIAS }
}

function guardarCache(id, filas) {
  try { localStorage.setItem(claveCache(id), JSON.stringify([...filas.values()])) }
  catch { /* La sincronización sigue disponible si el dispositivo no admite una copia local. */ }
}

export default function PreferenciasDigitacionesProvider({ children }) {
  const [usuario, setUsuario] = useState(undefined)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [datos, setDatos] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const propietario = useRef(null)
  const lectura = useRef(null)
  const escritura = useRef(false)
  const id = usuario?.id

  useEffect(() => {
    const { data: { subscription } } = supabaseDigitaciones.auth.onAuthStateChange((_, sesion) => {
      const actual = sesion?.user ?? null
      if (propietario.current !== actual?.id) {
        lectura.current?.abort()
        propietario.current = actual?.id
        setDatos(actual ? { id: actual.id, filas: leerCache(actual.id), estado: 'cargando' } : null)
      }
      setUsuario(actual)
    })
    const revisarRed = () => setOnline(navigator.onLine)
    window.addEventListener('online', revisarRed)
    window.addEventListener('offline', revisarRed)
    return () => {
      subscription.unsubscribe()
      window.removeEventListener('online', revisarRed)
      window.removeEventListener('offline', revisarRed)
    }
  }, [])

  const actualizar = useCallback(async () => {
    if (!id || !navigator.onLine || escritura.current || propietario.current !== id) return
    lectura.current?.abort()
    const solicitud = new AbortController()
    lectura.current = solicitud
    setDatos(actual => ({ id, filas: actual?.id === id ? actual.filas : leerCache(id), estado: 'cargando' }))
    try {
      const filas = await repositorio.listar(id, solicitud.signal)
      if (solicitud.signal.aborted || propietario.current !== id) return
      guardarCache(id, filas)
      setDatos({ id, filas, estado: 'listo' })
    } catch {
      if (solicitud.signal.aborted || propietario.current !== id) return
      setDatos(actual => ({ ...actual, estado: 'error' }))
    }
  }, [id])

  useEffect(() => {
    if (!id || !online) return
    actualizar()
    let ultimaConsulta = Date.now()
    function alVolver() {
      if (document.visibilityState === 'visible' && Date.now() - ultimaConsulta >= 30_000) {
        ultimaConsulta = Date.now()
        actualizar()
      }
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      lectura.current?.abort()
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [actualizar, id, online])

  const preferencias = id && datos?.id === id ? datos.filas : VACIAS
  const estado = usuario === undefined ? 'sesion' : !usuario ? 'sinSesion' : !online ? 'offline' : datos?.estado ?? 'cargando'

  async function escribir(calidad, patron, revision, digitacion) {
    if (estado !== 'listo' || escritura.current || propietario.current !== id || !navigator.onLine) {
      throw new Error('Conectate y actualizá tus digitaciones para guardar cambios.')
    }
    escritura.current = true
    setOcupado(true)
    lectura.current?.abort()
    try {
      const fila = digitacion
        ? await repositorio.guardar(id, calidad, patron, digitacion, revision)
        : await repositorio.restablecer(id, calidad, patron, revision)
      if (propietario.current !== id) throw new Error('Cambió la sesión. Volvé a abrir el editor.')
      const copia = new Map(preferencias)
      const clave = claveDigitacion(calidad, patron)
      if (digitacion) copia.set(clave, fila)
      else copia.delete(clave)
      guardarCache(id, copia)
      setDatos({ id, filas: copia, estado: 'listo' })
    } finally {
      escritura.current = false
      setOcupado(false)
    }
  }

  async function iniciarSesion(email, password) {
    const { error } = await supabaseDigitaciones.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error('No se pudo iniciar sesión. Revisá el correo, la contraseña y la conexión.')
  }

  async function cerrarSesion() {
    const { error } = await supabaseDigitaciones.auth.signOut({ scope: 'local' })
    if (error) throw new Error('No se pudo cerrar la sesión en este dispositivo.')
    if (id) try { localStorage.removeItem(claveCache(id)) } catch { /* Almacenamiento no disponible. */ }
  }

  return <PreferenciasDigitacionesContext.Provider value={{
    usuario, preferencias, estado, online, ocupado, actualizar, escribir, iniciarSesion, cerrarSesion,
  }}>{children}</PreferenciasDigitacionesContext.Provider>
}
