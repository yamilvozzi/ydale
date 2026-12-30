import { tr } from '../i18n/index.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { representacionDe } from '../lib/instrumentos/representacion'
import { contextoBajo, ConflictoDigitacion, preferenciasValidas, repositorioDigitaciones } from '../lib/preferenciasDigitacion'
import { useCuenta } from './cuenta'
import { PreferenciasDigitacionesContext } from './preferenciasDigitaciones'

export default function PreferenciasDigitacionesProvider({ children }) {
  const { id, cliente, espacio, espacioDigitacionesAnterior, accederSesion } = useCuenta()
  const claveCache = `${espacio}:digitaciones:v2`
  const [online, setOnline] = useState(() => navigator.onLine)
  const [datos, setDatos] = useState(() => {
    try {
      const copia = localStorage.getItem(claveCache) ?? localStorage.getItem(espacio + ':digitaciones') ?? localStorage.getItem(espacioDigitacionesAnterior)
      return { filas: preferenciasValidas(JSON.parse(copia), id), estado: 'cargando' }
    } catch {
      return { filas: new Map(), estado: 'cargando' }
    }
  })
  const [ocupado, setOcupado] = useState(false)
  const lectura = useRef(null)
  const escritura = useRef(false)

  const guardarCache = useCallback(filas => {
    accederSesion()
    try { localStorage.setItem(claveCache, JSON.stringify([...filas.values()])) }
    catch { /* La sincronización sigue disponible sin almacenamiento local. */ }
  }, [accederSesion, claveCache])

  useEffect(() => {
    const revisarRed = () => setOnline(navigator.onLine)
    window.addEventListener('online', revisarRed)
    window.addEventListener('offline', revisarRed)
    return () => {
      window.removeEventListener('online', revisarRed)
      window.removeEventListener('offline', revisarRed)
    }
  }, [])

  const actualizar = useCallback(async () => {
    if (!navigator.onLine || escritura.current || (lectura.current && !lectura.current.signal.aborted)) return
    const solicitud = new AbortController()
    lectura.current = solicitud
    setDatos(actual => ({ ...actual, estado: 'cargando' }))
    try {
      const [guitarra, bajo] = await Promise.all([
        repositorioDigitaciones(cliente).listar(id, solicitud.signal),
        repositorioDigitaciones(cliente, contextoBajo).listar(id, solicitud.signal),
      ])
      const filas = new Map([...guitarra, ...bajo])
      if (solicitud.signal.aborted) return
      guardarCache(filas)
      setDatos({ filas, estado: 'listo' })
    } catch {
      if (solicitud.signal.aborted) return
      setDatos(actual => ({ ...actual, estado: 'error' }))
    } finally {
      if (lectura.current === solicitud) lectura.current = null
    }
  }, [cliente, guardarCache, id])

  useEffect(() => {
    if (!online) return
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
  }, [actualizar, online])

  const preferencias = datos.filas
  const estado = !online ? 'offline' : datos.estado

  async function escribir(calidad, patron, revision, digitacion, contexto) {
    if (estado !== 'listo' || escritura.current || !navigator.onLine) {
      throw new Error(tr('Necesitás conexión y una copia sincronizada para guardar cambios.'))
    }
    accederSesion()
    escritura.current = true
    setOcupado(true)
    lectura.current?.abort()
    let conflicto = false
    try {
      const repositorio = repositorioDigitaciones(cliente, contexto)
      const fila = digitacion
        ? await repositorio.guardar(id, calidad, patron, digitacion, revision)
        : await repositorio.restablecer(id, calidad, patron, revision)
      const copia = new Map(preferencias)
      const clave = representacionDe({ contexto }).digitaciones.claveDigitacion(calidad, patron)
      if (digitacion) copia.set(clave, fila)
      else copia.delete(clave)
      guardarCache(copia)
      setDatos({ filas: copia, estado: 'listo' })
    } catch (error) {
      conflicto = error instanceof ConflictoDigitacion
      throw error
    } finally {
      escritura.current = false
      setOcupado(false)
      if (conflicto) {
        setDatos(actual => ({ ...actual, estado: 'error' }))
        actualizar()
      }
    }
  }

  return <PreferenciasDigitacionesContext.Provider value={{
    preferencias, estado, ocupado, actualizar, escribir,
  }}>{children}</PreferenciasDigitacionesContext.Provider>
}
