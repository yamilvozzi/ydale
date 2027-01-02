import test from 'node:test'
import assert from 'node:assert/strict'
import { digitaciones, escrita, concierto, llaves, saxoTenor } from './instrumentos/saxoTenor.js'
import { contextoInicial } from './instrumentos/registro.js'
import { alturaAbsoluta, NOTAS } from './teoria/notas.js'
import { TIPOS_ESCALA } from './escalas.js'
import { diagramaLlaves } from './llavesSaxo.js'
import { vistaAcordeTrompeta } from './vistaTrompeta.js'
import { guardarNotas, leerNotas } from './notasConAcordes.js'
import { imprimirPizarra, imprimirTema, contenidoTemaPDF } from './impresionPDF.js'
import { normalizarPizarra, transponerPizarra } from './pizarra.js'
import { elegirIdioma, idiomas } from '../i18n/index.js'
import { elegirNotacion } from './notacion.js'
import { guardarVistas, leerVistas } from './espacioTrabajo.js'

const contexto = contextoInicial({ principal: saxoTenor.id })
const acorde = { id: 'c', contexto, nombre: 'Bb7' }
const arpegio = { id: 'a', contexto, tonica: 'Bb', calidad: '7' }

test('tenor en Si♭, contactos físicos y extremos del registro ordinario', () => {
  assert.deepEqual(concierto({ nota: 'C', octava: 4 }), { nota: 'Bb', octava: 2 })
  assert.deepEqual(escrita({ nota: 'B', octava: 2 }), { nota: 'C#', octava: 4 })
  assert.deepEqual(digitaciones(57), [])
  assert.deepEqual(digitaciones(90), [])
  assert.equal(digitaciones(58)[0].llaves, '123456Ca')
  assert.equal(digitaciones(73)[0].llaves, '')
  assert.equal(digitaciones(74)[0].llaves, 'O123456')
  assert.deepEqual(digitaciones(70).map(d => d.llaves), ['1b','12s','14'])
  assert.deepEqual(digitaciones(89).map(d => d.llaves), ['ODEFh','Of2'])
  for (let midi = 58; midi <= 89; midi++) {
    assert.ok(digitaciones(midi).length)
    for (const d of digitaciones(midi)) {
      assert.equal(d.llaves.includes('O'), midi >= 74)
      assert.equal(diagramaLlaves(d.llaves).filter(t => t.activa).length, d.llaves.length)
    }
  }
})

test('recorridos del tenor en todos los registros y grafías', () => {
  for (const tonica of [...NOTAS, 'Bb','Db','Eb','Gb','Ab']) {
    for (const formula of [...TIPOS_ESCALA.map(t => ({ tipo: t.valor })), { calidad: '' }, { calidad: 'maj7' }]) {
      const datos = { contexto, tonica, ...formula }
      for (const r of llaves.secuencia(datos).registros) {
        const { notas } = llaves.secuencia(datos, { inicio: r.midi })
        assert.equal(notas[0].midi, r.midi)
        assert.equal(notas.at(-1).midi - r.midi, r.descendente ? -12 : 12)
        for (const n of notas) {
          assert.equal(alturaAbsoluta(n.real) + 14, n.midi)
          assert.deepEqual(concierto(n.parte), n.real)
          assert.ok(n.opciones.length)
        }
      }
    }
  }
})

test('referencia de tenor, reapertura, alternativa y PDF sin alterar el original', t => {
  const memoria = new Map()
  const previo = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (k, v) => memoria.set(k, v), getItem: k => memoria.get(k),
  } })
  t.after(() => {
    if (previo) Object.defineProperty(globalThis, 'localStorage', previo)
    else delete globalThis.localStorage
  })
  const arreglo_v2 = guardarNotas({ texto: '', acordes: [acorde], arpegios: [arpegio] })
  assert.deepEqual(leerNotas(arreglo_v2).arpegios[0], arpegio)
  const pizarra = normalizarPizarra({ version: 2, elementos: [{ tipo: 'acorde', datos: acorde }, { tipo: 'arpegio', datos: arpegio }] })
  const grafico = { claveVista: 'acorde:Bb7', escrita: true, alternativas: { 70: 1 } }
  const vista = { instrumento: saxoTenor.id, grafico }
  guardarVistas('u','p',new Map([['c',vista],['a',{ ...vista, grafico: { ...grafico, claveVista: 'Bb:7', inicio: 84, modo: 'Grados' } }]]))
  const vistas = leerVistas('u','p')
  assert.equal(vistas.get('a').grafico.inicio, 84)
  const parte = vistaAcordeTrompeta(acorde, vistas.get('c').grafico)
  assert.deepEqual(parte.notas.map(n => n.nombre), ['C4','E4','G4','Bb4'])
  assert.equal(parte.notas[3].llaves, '12s')
  assert.equal(transponerPizarra(pizarra,2).elementos[0].datos.nombre,'C7')
  try {
    for (const idioma of Object.keys(idiomas)) for (const sistema of ['latina','americana']) {
      elegirIdioma(idioma)
      elegirNotacion(sistema)
      for (const html of [imprimirPizarra(pizarra,null,'vertical',vistas), imprimirTema(contenidoTemaPDF({ arreglo_v2 }),['acordes'],'vertical',vistas)]) {
        assert.ok(html.includes(sistema === 'latina' ? 'Do6' : 'C6'))
        assert.equal(html.match(/class="llaves"/g).length,9)
        assert.ok(!html.includes('undefined'))
      }
    }
  } finally { elegirIdioma('es'); elegirNotacion('americana') }
  assert.equal(acorde.nombre, 'Bb7')
})
