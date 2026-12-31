import { tr } from '../i18n/index.js'
const CONTROLADORES = new WeakMap()
const TABLAS = new Set(['temas', 'escalas', 'setlists', 'pizarras'])
const RPC_LECTURA = new Set(['ydale_get_setlist', 'ydale_es_propietario_legado'])
const LIMITE_COPIAS = 100

function workerActual() {
  const controlador = globalThis.navigator?.serviceWorker?.controller
  if (!controlador) return Promise.resolve(true)
  if (!CONTROLADORES.has(controlador)) {
    CONTROLADORES.set(controlador, new Promise(resolve => {
      const canal = new MessageChannel()
      const terminar = compatible => {
        clearTimeout(temporizador)
        canal.port1.close()
        resolve(compatible)
      }
      const temporizador = setTimeout(() => terminar(false), 600)
      canal.port1.onmessage = evento => terminar(evento.data === true)
      controlador.postMessage('ydale:cache-por-cuenta', [canal.port2])
    }).then(compatible => {
      // Un worker inactivo puede tardar en arrancar, por ejemplo al volver
      // del fondo en móvil. Una comprobación fallida se puede reintentar.
      if (!compatible) CONTROLADORES.delete(controlador)
      return compatible
    }))
  }
  return CONTROLADORES.get(controlador)
}

export function claveLecturaCuenta(url, init = {}) {
  const destino = new URL(url)
  const recurso = destino.pathname.split('/rest/v1/')[1]
  const metodo = init.method ?? 'GET'
  const lecturaTabla = metodo === 'GET' && TABLAS.has(recurso)
  const lecturaRpc = metodo === 'POST' && recurso?.startsWith('rpc/') && RPC_LECTURA.has(recurso.slice(4))
  if (!lecturaTabla && !lecturaRpc) return null

  const headers = new Headers(init.headers)
  const variantes = ['accept', 'accept-profile', 'prefer', 'range', 'range-unit'].map(nombre => headers.get(nombre))
  const clave = JSON.stringify([metodo, destino.href, variantes, lecturaRpc ? init.body : null])
  // Nunca usar la petición autenticada como entrada de CacheStorage.
  return `https://ydale.invalid/__ydale_datos_offline/${encodeURIComponent(clave)}`
}

export function fetchDeCuenta({
  espacio, accederSesion,
  red = globalThis.fetch, storage = globalThis.caches,
  online = () => globalThis.navigator?.onLine !== false, comprobarWorker = workerActual,
}) {
  return async (url, init) => {
    const clave = claveLecturaCuenta(url, init)
    const comprobarCuenta = () => {
      init?.signal?.throwIfAborted()
      // Se comprueba también después de esperar a la red o al disco.
      return accederSesion()
    }
    comprobarCuenta()

    const controlAcceso = new URL(url).pathname.endsWith('/rpc/ydale_es_propietario_legado')
    const cache = clave && storage ? await storage.open(`${espacio}:${controlAcceso ? 'acceso' : 'lecturas'}`).catch(() => null) : null
    const leerCopia = async () => {
      const copia = await cache?.match(clave).catch(() => null)
      comprobarCuenta()
      if (copia?.headers.get('x-ydale-status') === '206') {
        return new Response(copia.body, { status: 206, headers: copia.headers })
      }
      return copia
    }
    let respuesta
    try {
      if (!online()) throw new Error(tr('Sin conexión'))
      if (!await comprobarWorker()) throw new Error(tr('Actualizá {{aplicacion}} para acceder a los datos'))
      comprobarCuenta()
      const control = clave ? new AbortController() : null
      const cancelar = () => control?.abort(init.signal.reason)
      const espera = control ? setTimeout(() => control.abort(), 6000) : null
      if (control) init?.signal?.addEventListener('abort', cancelar, { once: true })
      try {
        respuesta = await red(url, { ...init, signal: control?.signal ?? init?.signal, cache: 'no-store' })
      } finally {
        clearTimeout(espera)
        init?.signal?.removeEventListener('abort', cancelar)
      }
    } catch (error) {
      comprobarCuenta()
      const copia = await leerCopia()
      if (copia) return copia
      throw error
    }
    comprobarCuenta()
    if (respuesta.ok && cache) {
      try {
        const copia = respuesta.clone()
        const headers = new Headers(copia.headers)
        headers.delete('vary')
        if (copia.status === 206) headers.set('x-ydale-status', '206')
        await cache.put(clave, new Response(copia.body, { status: copia.status === 206 ? 200 : copia.status, headers }))
        const entradas = await cache.keys()
        await Promise.all(entradas.slice(0, Math.max(0, entradas.length - LIMITE_COPIAS)).map(entrada => cache.delete(entrada)))
      } catch { /* La sesión sigue funcionando si el navegador limita la caché. */ }
    } else if ([401, 403].includes(respuesta.status) && cache) {
      await cache.delete(clave).catch(() => {})
    }
    comprobarCuenta()
    return respuesta
  }
}
