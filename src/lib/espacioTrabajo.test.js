import assert from 'node:assert/strict'
import test from 'node:test'
import { leerActivo, guardarActivo, leerVistas, guardarVistas, vistaElemento } from './espacioTrabajo.js'
import { imprimirPizarra } from './impresionPDF.js'

function almacenamiento(t) {
  const previo = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const datos = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: clave => datos.get(clave) ?? null,
    setItem: (clave, valor) => datos.set(clave, valor),
    removeItem: clave => datos.delete(clave),
  } })
  t.after(() => {
    if (previo) Object.defineProperty(globalThis, 'localStorage', previo)
    else delete globalThis.localStorage
  })
  return datos
}

test('el último instrumento es local a la cuenta y debe seguir configurado', t => {
  almacenamiento(t)
  const perfil = { principal: 'guitarra', secundarios: ['bajo4', 'trompetaBb'] }
  guardarActivo('a', perfil.principal, 'trompetaBb')
  assert.equal(leerActivo('a', perfil), 'trompetaBb')
  assert.equal(leerActivo('b', perfil), 'guitarra')
  assert.equal(leerActivo('a', { ...perfil, secundarios: [] }), 'guitarra')
  assert.equal(leerActivo('a', { ...perfil, principal: 'bajo5' }), 'bajo5')
})

test('la misma tarjeta conserva vistas independientes por cuenta, canción, pizarra y borrador', t => {
  almacenamiento(t)
  const datos = { id: 'x', contexto: { instrumento: 'bajo5', afinacion: 'estandar' } }
  const vistas = new Map([['x', { instrumento: 'bajo5', referenciaActiva: true, patrones: [1, 3],
    preferenciaEnarmonica: 'b', grafico: { claveVista: 'C:7', modo: 'Grados',
      patronesDestacados: [2], gradosDestacados: [3, 7] } }]])
  guardarVistas('a', 'tema:1', vistas)
  const leidas = leerVistas('a', 'tema:1')
  assert.deepEqual(leidas, vistas)
  assert.equal(vistaElemento(leidas, datos).referenciaActiva, true)
  assert.equal(vistaElemento(leidas, { id: 'x' }), undefined)
  assert.equal(leerVistas('b', 'tema:1').size, 0)
  for (const otro of ['tema:2', 'pizarra:1', 'borrador']) assert.equal(leerVistas('a', otro).size, 0)
  guardarVistas('a', 'pizarra:1', vistas)
  guardarVistas('a', 'tema:1', new Map())
  assert.deepEqual(leerVistas('a', 'pizarra:1'), vistas)
  assert.equal(leerVistas('a', 'tema:1').size, 0)
})

test('el PDF recupera registro, lectura y alternativa sin alterar la pizarra', t => {
  almacenamiento(t)
  const datos = { id: 'x', tonica: 'Bb', tipo: 'mayor', contexto: { instrumento: 'trompetaBb', afinacion: 'Bb' } }
  const pizarra = { version: 2, elementos: [{ tipo: 'escala', datos }] }
  const original = structuredClone(pizarra)
  const grafico = { claveVista: 'Bb:mayor', modo: 'Grados', escrita: true, inicio: 72, alternativas: { 72: 1 } }
  const vistas = new Map([['x', { instrumento: 'trompetaBb', grafico }]])
  guardarVistas('a', 'borrador', vistas)
  const pdf = imprimirPizarra(pizarra, null, 'vertical', leerVistas('a', 'borrador'))
  assert.equal(pdf, imprimirPizarra(pizarra, null, 'vertical', vistas))
  assert.ok(pdf.includes('C5'))
  assert.deepEqual(pizarra, original)
})

test('una copia dañada no bloquea la carga ni activa patrones incompatibles', t => {
  const datos = almacenamiento(t)
  guardarVistas('a', 'tema:1', new Map([['x', { instrumento: 'bajo4', patrones: [1, 5, 3, null] }]]))
  assert.deepEqual(leerVistas('a', 'tema:1').get('x').patrones, [1, 3])
  datos.set([...datos.keys()][0], '{')
  assert.equal(leerVistas('a', 'tema:1').size, 0)
})
