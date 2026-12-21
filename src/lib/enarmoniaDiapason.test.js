import assert from 'node:assert/strict'
import test from 'node:test'
import { datosConGrafia, tonicaEnarmonica } from './enarmoniaDiapason.js'
import { patronesCagedEscala } from './cagedEscalas.js'
import { patronesCagedArpegio } from './cagedArpegios.js'
import { obtenerMarcadoresEscala, TIPOS_ESCALA } from './escalas.js'
import { obtenerMarcadoresArpegio, TRIADAS_ARPEGIO, SEPTIMAS_ARPEGIO } from './arpegios.js'
import { imprimirPizarra } from './impresionPDF.js'

test('las cinco parejas enarmónicas mantienen posiciones, grados e intervalos en las 19 familias', () => {
  const compararMarcadores = (original, alternativo) => {
    const funciones = mapa => [...mapa].map(([altura, { grado, intervalo, esTonica, esNotaBlues }]) =>
      [altura, grado, intervalo, esTonica, esNotaBlues])
    assert.deepEqual(funciones(original), funciones(alternativo))
  }
  for (const [sostenido, bemol] of [['C#', 'Db'], ['D#', 'Eb'], ['F#', 'Gb'], ['G#', 'Ab'], ['A#', 'Bb']]) {
    assert.equal(tonicaEnarmonica(sostenido), bemol)
    assert.equal(tonicaEnarmonica(bemol), sostenido)
    for (const { valor } of TIPOS_ESCALA) {
      const escala = { tonica: sostenido, tipo: valor }
      const visible = datosConGrafia(escala, 'b')
      assert.equal(visible.tonica, bemol)
      assert.deepEqual(datosConGrafia(visible, '#'), escala)
      assert.deepEqual(patronesCagedEscala(sostenido, valor, 22), patronesCagedEscala(bemol, valor, 22))
      compararMarcadores(obtenerMarcadoresEscala(sostenido, valor), obtenerMarcadoresEscala(bemol, valor))
    }
    for (const { calidad } of [...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO]) {
      const arpegio = { tonica: sostenido, calidad }
      const visible = datosConGrafia(arpegio, 'b')
      assert.equal(visible.tonica, bemol)
      assert.deepEqual(patronesCagedArpegio(arpegio, 22), patronesCagedArpegio(visible, 22))
      compararMarcadores(obtenerMarcadoresArpegio(arpegio), obtenerMarcadoresArpegio(visible))
    }
  }
  for (const tonica of ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Cb', 'B#', 'E#', 'Fb']) {
    assert.equal(tonicaEnarmonica(tonica), undefined)
  }
})

test('el PDF usa la grafía por tarjeta y conserva el acorde destacado y la capa de referencia', () => {
  const escala = { id: 'esc', tonica: 'G#', tipo: 'mayor',
    resaltado: { acordes: [{ id: 'chip', nombre: 'C#', tonica: 'G#' }], seleccionado: 'chip' } }
  const arpegio = { id: 'arp', tonica: 'G#', calidad: 'maj7', escalaReferencia: { tonica: 'G#', tipo: 'mayor' } }
  const otro = { ...arpegio, id: 'otro', escalaReferencia: { tonica: 'Db', tipo: 'mayor' } }
  assert.equal(datosConGrafia(otro, 'b').escalaReferencia, otro.escalaReferencia)
  const pizarra = { elementos: [{ tipo: 'escala', datos: escala },
    { tipo: 'arpegio', datos: arpegio }, { tipo: 'arpegio', datos: otro }] }
  const original = structuredClone(pizarra)
  const vistas = new Map([
    ['esc', { preferenciaEnarmonica: 'b' }],
    ['arp', { preferenciaEnarmonica: 'b', referenciaActiva: true, patrones: [2] }],
    ['otro', { referenciaActiva: true, patrones: [2] }],
  ])
  const html = imprimirPizarra(pizarra, null, 'apaisado', vistas)
  assert.match(html, /Ab · Jónico/)
  assert.match(html, /Acorde destacado: C#/)
  assert.match(html, /Arpegio · Abmaj7/)
  assert.match(html, /Composición: Ab · C · Eb · G/)
  assert.match(html, /Escala de referencia: Ab mayor/)
  assert.match(html, /class="nota-referencia"/)
  assert.match(html, /Arpegio · G#maj7/)
  assert.match(html, /Escala de referencia: Db mayor/)
  assert.deepEqual(pizarra, original)
})
