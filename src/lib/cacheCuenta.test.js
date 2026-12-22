import assert from 'node:assert/strict'
import test from 'node:test'
import { claveLecturaCuenta, fetchDeCuenta } from './cacheCuenta.js'
import { rutaDespuesDeAcceso } from './rutasAcceso.js'

const origen = 'https://example.invalid/rest/v1/'
const temas = `${origen}temas?select=id,nombre`
const detalle = `${origen}rpc/ydale_get_setlist`
const headers = { Authorization: 'Bearer sesion-privada', Range: '0-4' }

test('la caché distingue páginas y consultas de setlist sin guardar tokens o aceptar escrituras', () => {
  const clave = claveLecturaCuenta(temas, { headers })
  assert.ok(clave)
  assert.doesNotMatch(clave, /sesion-privada/)
  assert.notEqual(clave, claveLecturaCuenta(temas, { headers: { ...headers, Range: '5-9' } }))
  assert.notEqual(claveLecturaCuenta(detalle, { method: 'POST', body: '{"p_id":"A"}' }),
    claveLecturaCuenta(detalle, { method: 'POST', body: '{"p_id":"B"}' }))
  assert.equal(claveLecturaCuenta(temas, { method: 'PATCH' }), null)
  assert.equal(claveLecturaCuenta(`${origen}digitaciones_arpegios`), null)
  assert.equal(claveLecturaCuenta(`${origen}rpc/ydale_save_setlist`, { method: 'POST' }), null)
})

test('dos cuentas recuperan sólo sus copias y una sesión reemplazada no recibe respuestas pendientes', async () => {
  const copias = new Map()
  const storage = { async open(nombre) {
    if (!copias.has(nombre)) copias.set(nombre, new Map())
    const cache = copias.get(nombre)
    return {
      put: async (clave, respuesta) => cache.set(clave, respuesta),
      match: async clave => cache.get(clave)?.clone(),
      keys: async () => [...cache.keys()],
      delete: async clave => cache.delete(clave),
    }
  } }
  let activa = 'ana'
  let conectado = true
  let pendiente
  let status = 200
  function cliente(id) {
    return fetchDeCuenta({
      espacio: `pruebas:${id}`,
      accederSesion: () => { if (activa !== id) throw new DOMException('Sesión cambiada', 'AbortError') },
      red: async () => {
        if (pendiente) await pendiente
        return new Response(JSON.stringify([id]), { status })
      },
      storage, comprobarWorker: async () => true, online: () => conectado,
    })
  }
  const ana = cliente('ana')
  const leo = cliente('leo')
  assert.deepEqual(await (await ana(temas, { headers })).json(), ['ana'])
  activa = 'leo'
  conectado = false
  await assert.rejects(leo(temas, { headers }), /Sin conexión/)
  await assert.rejects(ana(temas, { headers }), { name: 'AbortError' })
  conectado = true
  assert.deepEqual(await (await leo(temas, { headers })).json(), ['leo'])
  conectado = false
  assert.deepEqual(await (await leo(temas, { headers })).json(), ['leo'])

  conectado = true
  status = 403
  assert.equal((await leo(temas, { headers })).status, 403)
  conectado = false
  await assert.rejects(leo(temas, { headers }), /Sin conexión/)

  conectado = true
  status = 200
  let resolver
  pendiente = new Promise(resolve => { resolver = resolve })
  const solicitud = leo(temas, { headers })
  await new Promise(resolve => setImmediate(resolve))
  activa = 'ana'
  resolver()
  await assert.rejects(solicitud, { name: 'AbortError' })
  conectado = false
  assert.deepEqual(await (await ana(temas, { headers })).json(), ['ana'])
})

test('el callback sólo restaura rutas internas de YDALE', () => {
  assert.equal(rutaDespuesDeAcceso('/tema/tema-1/estructura?setlist=show-1'), '/tema/tema-1/estructura?setlist=show-1')
  for (const valor of ['//example.com', '/\\example.com', '/auth/callback', '/%2F%2Fexample.com', 'https://example.com']) {
    assert.equal(rutaDespuesDeAcceso(valor), '/')
  }
})
