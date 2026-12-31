import test from 'node:test'
import assert from 'node:assert/strict'
import { trompeta, escrita, concierto, digitaciones } from './instrumentos/trompeta.js'
import { representacionDe, representacionInicial } from './instrumentos/representacion.js'
import { contextoInicial } from './instrumentos/registro.js'
import { alturaAbsoluta, NOTAS } from './teoria/notas.js'
import { TIPOS_ESCALA } from './escalas.js'
import { SEPTIMAS_ARPEGIO, TRIADAS_ARPEGIO } from './arpegios.js'
import { vistaAcordeTrompeta, vistaTrompeta } from './vistaTrompeta.js'
import { leerPerfil } from './perfil.js'
import { guardarNotas, leerNotas } from './notasConAcordes.js'
import { documentoPizarra, normalizarPizarra, transponerPizarra } from './pizarra.js'
import { contenidoTemaPDF, imprimirPizarra, imprimirTema } from './impresionPDF.js'
import { elegirIdioma, idiomas, tr } from '../i18n/index.js'
import { elegirNotacion } from './notacion.js'

const contexto = contextoInicial({ principal: trompeta.id })
const escala = { id: 'e', tonica: 'Bb', tipo: 'mayor', contexto }
const arpegio = { id: 'a', tonica: 'Bb', calidad: 'maj7', contexto, escalaReferencia: { tonica: 'Bb', tipo: 'mayor' } }
const adaptador = representacionDe(escala)

test('trompeta en Si bemol, registro escrito y parciales de las digitaciones de Yamaha', () => {
  assert.deepEqual(contexto, { instrumento: 'trompetaBb', afinacion: 'Bb' })
  assert.deepEqual(concierto({ nota: 'C', octava: 4 }), { nota: 'Bb', octava: 3 })
  assert.deepEqual(escrita({ nota: 'C', octava: 4 }), { nota: 'D', octava: 4 })
  assert.deepEqual(digitaciones(53), [])
  assert.deepEqual(digitaciones(85), [])
  for (let midi = 54; midi <= 84; midi++) {
    const opciones = digitaciones(midi)
    assert.ok(opciones.length)
    for (const { pistones, parcial } of opciones) {
      assert.equal(pistones.length, 3)
      const abierta = 48 + Math.round(12 * Math.log2(parcial))
      assert.equal(abierta - Number(pistones[0]) * 2 - Number(pistones[1]) - Number(pistones[2]) * 3, midi)
    }
  }
  const codigos = midi => digitaciones(midi).map(d => d.pistones.map(Number).join(''))
  assert.deepEqual(codigos(54), ['111'])
  assert.deepEqual(codigos(62), ['101'])
  assert.deepEqual(codigos(74), ['100','101'])
  assert.deepEqual(codigos(76), ['000','110','001'])
  assert.deepEqual([60,72,84].map(m => digitaciones(m)[0].parcial), [2,4,8])
})

test('la referencia conserva los grados del acorde y sus pistones al cambiar de lectura, sin trazar un arpegio', () => {
  const acorde = { nombre: 'Bbmaj9', contexto }
  const alternativas = { 64: 1, 67: 1 }
  const real = vistaAcordeTrompeta(acorde, { alternativas })
  const parte = vistaAcordeTrompeta(acorde, { alternativas, escrita: true })
  assert.equal(parte.titulo, 'Cmaj9')
  assert.deepEqual(real.notas.map(n => n.nombre), ['Bb3', 'D4', 'F4', 'A4', 'C4'])
  assert.deepEqual(parte.notas.map(n => n.nombre), ['C4', 'E4', 'G4', 'B4', 'D4'])
  assert.deepEqual(parte.notas.map(n => n.grado), [1, 3, 5, 7, 9])
  for (const [i, nota] of parte.notas.entries()) {
    assert.equal(alturaAbsoluta(real.notas[i].real) + 2, nota.midi)
    assert.deepEqual(nota.pistones, real.notas[i].pistones)
    assert.equal(nota.parcial, real.notas[i].parcial)
  }
  const recorrido = vistaTrompeta({ ...arpegio, calidad: 'maj9' }, { escrita: true, alternativas })
  assert.deepEqual(recorrido.notas.map(n => n.nombre), ['C4', 'D4', 'E4', 'G4', 'B4', 'C5'])
})

test('cada escala y arpegio de trompeta recorre una octava íntegra en cada registro sin doble transporte', () => {
  const tipos = [...TIPOS_ESCALA.map(t => ({ tipo: t.valor })),
    ...[...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO].map(t => ({ calidad: t.calidad }))]
  for (const tonica of [...NOTAS,'Db','Eb','Gb','Ab','Bb']) for (const tipo of tipos) {
    const datos = { tonica, ...tipo, contexto }
    const { registros } = adaptador.secuencia(datos)
    assert.ok(registros.length >= 2)
    for (const inicio of registros) {
      const { notas } = adaptador.secuencia(datos, { inicio: inicio.midi })
      assert.equal(notas[0].midi, inicio.midi)
      assert.equal(notas.at(-1).midi - inicio.midi, inicio.descendente ? -12 : 12)
      for (const n of notas) {
        assert.deepEqual(concierto(n.parte), n.real)
        assert.equal(alturaAbsoluta(n.real) + 2, n.midi)
        assert.ok(n.parcial && n.midi >= 54 && n.midi <= 84)
      }
    }
  }
})

test('perfil, documento mixto, transporte explícito y reapertura conservan los cuatro contextos', () => {
  const secundarios = ['guitarra','bajo4','bajo5']
  const perfil = leerPerfil({ user_metadata: { perfilMusical: { principal: trompeta.id, secundarios } } })
  assert.equal(representacionInicial(perfil), adaptador)
  assert.deepEqual(perfil.secundarios, secundarios)
  assert.equal(adaptador.diapason, undefined)
  const elementos = secundarios.map(id => ({ tipo: 'escala', datos: { ...escala, id, contexto: contextoInicial({ principal: id }) } }))
  elementos.push({ tipo: 'arpegio', datos: arpegio })
  const guardado = JSON.stringify(documentoPizarra({ version: 2, elementos }))
  const leido = normalizarPizarra(JSON.parse(guardado))
  const nuevo = transponerPizarra(leido, 2)
  assert.deepEqual(nuevo.elementos.map(e => e.datos.contexto.instrumento), [...secundarios, trompeta.id])
  assert.equal(nuevo.elementos.at(-1).datos.tonica, 'C')
  assert.equal(adaptador.secuencia(nuevo.elementos.at(-1).datos).notas[0].parte.nota, 'D')
  assert.equal(leido.elementos.at(-1).datos.tonica, 'Bb')
  assert.ok(imprimirPizarra(leido).includes('class="pistones"'))
})

test('Repertorio y Pizarra imprimen la misma lectura, registro, grado y alternativa sin cambiar los originales', () => {
  const tema = { notas: 'Mi texto', arreglo_v2: guardarNotas({ texto: 'Mi texto', acordes: [], arpegios: [arpegio] }) }
  const pizarra = { version: 2, elementos: [{ tipo: 'escala', datos: escala }, { tipo: 'arpegio', datos: arpegio }] }
  const copia = structuredClone({ tema, pizarra })
  assert.deepEqual(leerNotas(tema.arreglo_v2).arpegios[0], arpegio)
  const grafico = { claveVista: 'Bb:maj7', escrita: true, inicio: 72, modo: 'Grados', alternativas: { 76: 2 } }
  const vistas = new Map([['a', { grafico, referenciaActiva: true }]])
  try {
    for (const idioma of Object.keys(idiomas)) for (const sistema of ['americana','latina']) {
      elegirIdioma(idioma)
      elegirNotacion(sistema)
      const secuencia = vistaTrompeta(arpegio, grafico, true)
      assert.deepEqual(secuencia.notas[1].pistones, [false,false,true])
      assert.equal(secuencia.notas[1].principal, '3')
      const html = imprimirTema(contenidoTemaPDF(tema,[escala]), ['escala','acordes'], 'vertical', vistas)
      for (const pdf of [html, imprimirPizarra(pizarra, null, 'vertical', vistas)]) {
        assert.ok(pdf.includes(tr('Trompeta') + ' · ' + tr('Tonalidad escrita')))
        assert.ok(pdf.includes(tr('Arpegio · {{v0}}', { v0: sistema === 'latina' ? 'Domaj7' : 'Cmaj7' })))
        assert.ok(pdf.includes(sistema === 'latina' ? 'Sib3' : 'Bb3'))
        assert.ok(pdf.includes(secuencia.guia))
        assert.ok(pdf.includes('<b>3</b><small>' + secuencia.notas[1].nombre + '</small><i class="libre"></i><i class="libre"></i><i class="presionado"></i>'))
      }
    }
  } finally { elegirIdioma('es'); elegirNotacion('americana') }
  assert.deepEqual({ tema, pizarra }, copia)
})

test('la trompeta reabre arpegios suspendidos y extendidos en el registro elegido', () => {
  for (const calidad of ['sus2', '7sus4', 'maj9', '13']) {
    const datos = { ...arpegio, calidad }
    const guardado = leerNotas(guardarNotas({ acordes: [], arpegios: [datos] })).arpegios[0]
    assert.equal(guardado.calidad, calidad)
    assert.deepEqual(guardado.contexto, contexto)
    const { notas } = adaptador.secuencia(guardado)
    assert.ok(notas.every(n => n.pistones.length === 3))
    assert.deepEqual(notas.map(n => n.midi), notas.map(n => n.midi).sort((a,b) => a-b))
    assert.equal(notas.at(-1).midi - notas[0].midi, 12)
    if (calidad === '13') assert.ok(notas.some(n => n.grado === 13))
  }
})
