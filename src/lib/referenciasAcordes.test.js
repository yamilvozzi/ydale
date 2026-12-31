import assert from 'node:assert/strict'
import test from 'node:test'
import { interpretarAcorde } from './analisisAcordes.js'
import { representacionDe, vistaAcorde } from './instrumentos/representacion.js'
import { normalizarAcorde, leerNotas, guardarNotas } from './notasConAcordes.js'
import { normalizarPizarra, ponerElemento, pizarraVacia, transponerPizarra } from './pizarra.js'
import { contenidoTemaPDF, imprimirPizarra, imprimirTema } from './impresionPDF.js'
import { claveAcordeTrompeta, vistaAcordeTrompeta } from './vistaTrompeta.js'
import { describirDigitacion, variantesDigitacion } from './bloquesPizarra.js'
import { vocesAcordeBajo } from './vistaAcordeBajo.js'
import { elegirNotacion } from './notacion.js'

const contexto = { instrumento: 'trompetaBb', afinacion: 'Bb' }

test('las referencias de trompeta conservan el acorde y su bajo en Repertorio, Pizarra y PDF', () => {
  const acorde = normalizarAcorde({ contexto, nombre: 'Bbmaj7/F' })
  const arpegio = { contexto, id: 'anterior', tonica: 'Bb', calidad: 'maj7' }
  const arreglo = guardarNotas({ texto: 'Ensayo', acordes: [acorde], arpegios: [arpegio] })
  assert.deepEqual(leerNotas(arreglo), { version: 2, texto: 'Ensayo', acordes: [acorde], arpegios: [arpegio] })
  const pizarra = normalizarPizarra(JSON.parse(JSON.stringify(ponerElemento(pizarraVacia(), 'acorde', acorde))))
  assert.deepEqual(pizarra.elementos, [{ tipo: 'acorde', datos: acorde }])
  assert.equal(transponerPizarra(pizarra, 2).elementos[0].datos.nombre, 'Cmaj7/G')
  assert.equal(describirDigitacion(acorde), 'Referencia armónica')
  assert.deepEqual(variantesDigitacion({ nombre: acorde.nombre }, [acorde]), [acorde])

  const real = vistaAcordeTrompeta(acorde)
  const grafico = { escrita: true, alternativas: { 64: 1 }, claveVista: claveAcordeTrompeta(acorde) }
  const parte = vistaAcordeTrompeta(acorde, grafico)
  assert.equal(real.titulo, 'Bbmaj7/F')
  assert.equal(parte.titulo, 'Cmaj7/G')
  assert.deepEqual(parte.notas.map(n => n.nombre), ['C4','E4','G4','B4'])
  assert.equal(parte.notas[2].bajo, true)
  assert.deepEqual(parte.notas[1].pistones, [false,false,true])
  assert.equal(vistaAcordeTrompeta({ ...acorde, nombre: 'C/F#' }).notas.at(-1).intervalo, 'Bajo')
  const vistas = new Map([[acorde.id, { instrumento: 'trompetaBb', grafico }]])
  for (const sistema of ['americana', 'latina']) {
    elegirNotacion(sistema)
    try {
      const tema = contenidoTemaPDF({ arreglo_v2: arreglo })
      for (const html of [imprimirPizarra(pizarra, null, 'vertical', vistas), imprimirTema(tema, ['acordes'], 'vertical', vistas)]) {
        assert.match(html, /Referencia armónica · Una nota por vez/)
        assert.ok(html.includes(sistema === 'latina' ? 'Domaj7/Sol' : 'Cmaj7/G'))
        assert.match(html, /Trompeta · Tonalidad escrita/)
      }
    } finally { elegirNotacion('americana') }
  }
})

test('ambos bajos exportan la fundamental guardada e identifican una sola voz después de editarla', () => {
  for (const instrumento of ['bajo4','bajo5']) {
    const contexto = { instrumento, afinacion: 'estandar' }
    const adaptador = representacionDe({ contexto })
    const base = interpretarAcorde('E7/G#')
    const [propuesta] = adaptador.propuestasDelModal(base, { voces: '1' })
    const nota = adaptador.propuestaAEditable(base, propuesta)
    assert.equal(nota.nombre, 'E')
    assert.deepEqual(vocesAcordeBajo(nota), ['E'])
    const fila = nota.tonica.cuerda
    const columna = nota.tonica.traste
    assert.equal(vistaAcorde(nota).filas[fila].abierta?.estado, 'aire')
    // Desplazar el dibujo un traste desde la cejuela con el editor de cuerdas.
    const movida = adaptador.editor.editarCelda(nota, fila, columna + 1, false)
    const editada = normalizarAcorde({ ...movida, nombre: 'F#' })
    assert.deepEqual(vocesAcordeBajo(editada), ['F#'])
    const reabierta = leerNotas(guardarNotas({ acordes: [editada] })).acordes[0]
    assert.deepEqual(reabierta, editada)
    const pizarra = normalizarPizarra(ponerElemento(pizarraVacia(), 'acorde', reabierta))
    assert.match(imprimirPizarra(pizarra), /Bajo · Una voz/)
    assert.match(imprimirTema(contenidoTemaPDF({ arreglo_v2: guardarNotas({ acordes: [reabierta] }) }), ['acordes']), /Bajo · Una voz/)
  }
})

test('la guitarra conserva los bemoles de la propuesta en el editor, la tarjeta y los PDF', () => {
  const guitarra = representacionDe({})
  const base = interpretarAcorde('Eb')
  const [propuesta] = guitarra.propuestasDelModal(base, {})
  const acorde = guitarra.propuestaAEditable(base, propuesta)
  const arreglo_v2 = guardarNotas({ acordes: [acorde] })
  const [guardado] = leerNotas(arreglo_v2).acordes
  for (const editable of [true, false]) {
    const notas = vistaAcorde(guardado, editable).filas.flatMap(fila =>
      [fila.abierta, ...fila.celdas].filter(c => ['aire', 'presionada'].includes(c?.estado)).map(c => c.nota))
    assert.deepEqual(new Set(notas), new Set(['Eb', 'G', 'Bb']))
  }
  const pizarra = ponerElemento(pizarraVacia(), 'acorde', guardado)
  for (const html of [imprimirPizarra(pizarra), imprimirTema(contenidoTemaPDF({ arreglo_v2 }), ['acordes'])]) {
    assert.match(html, />Bb</)
    assert.doesNotMatch(html, />(D#|A#)</)
  }
  assert.deepEqual(guardado, acorde)
})
