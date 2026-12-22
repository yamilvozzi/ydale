import assert from 'node:assert/strict'
import test from 'node:test'
import { obtenerMarcadoresArpegio, SEPTIMAS_ARPEGIO, TRIADAS_ARPEGIO } from './arpegios.js'
import { FORMAS_CAGED, unionPatronesCaged } from './caged.js'
import { claveDigitacion, digitacionOriginal, patronesCagedArpegio, ventanasCagedArpegio } from './cagedArpegios.js'
import {
  alturaDigitacion, alternativasDigitacion, aparicionEditable, posicionesEditables, sustituirPosicion, validarDigitacion,
} from './digitacionesArpegio.js'
import { datosConGrafia } from './enarmoniaDiapason.js'
import { contenidoTemaPDF, imprimirPizarra, imprimirTema } from './impresionPDF.js'
import { guardarNotas } from './notasConAcordes.js'
import { crearCapaReferencia } from './referenciaArpegio.js'

const original = digitacionOriginal('7', 5)
const origen = { fila: 2, traste: 11 }
const destino = { fila: 3, traste: 6 }
const { traslado } = aparicionEditable(original, 9)
const personalizada = sustituirPosicion(original, traslado, origen, destino)
const preferencias = new Map([[claveDigitacion('7', 5), { digitacion: personalizada }]])

test('A7 permite trasladar C# de la cuarta cuerda en 11 a la tercera en 6 y lo transporta a otras tónicas', () => {
  assert.equal(traslado, -3)
  assert.equal(alturaDigitacion(origen), 61)
  assert.equal(alturaDigitacion(destino), 61)
  assert.ok(alternativasDigitacion(original, traslado, origen).some(p => p.fila === 3 && p.traste === 6))
  assert.ok(validarDigitacion('7', 5, personalizada))
  assert.deepEqual(original, digitacionOriginal('7', 5))
  assert.deepEqual(personalizada, [[12], [10, 13], [10], [9, 12], [11, 13], [12]])
  for (const [tonica, quitar, poner] of [['A', '3:11', '2:6'], ['B', '3:13', '2:8'], ['C', '3:14', '2:9'], ['F#', '3:8', '2:3']]) {
    const arpegio = { tonica, calidad: '7' }
    const antes = patronesCagedArpegio(arpegio, 22)
    const despues = patronesCagedArpegio(arpegio, 22, preferencias)
    for (let n = 1; n < 5; n++) assert.deepEqual(despues.get(n), antes.get(n))
    assert.ok(despues.get(5).has(poner) && !despues.get(5).has(quitar))
    const conjunto = unionPatronesCaged(despues, [2, 5])
    assert.deepEqual(conjunto, new Set([...despues.get(2), ...despues.get(5)]))
    assert.equal(unionPatronesCaged(despues, []), null)
    assert.equal(unionPatronesCaged(despues, [1, 2, 3, 4, 5]), null)
  }
  assert.deepEqual(patronesCagedArpegio({ tonica: 'A', calidad: 'maj7' }, 22, preferencias),
    patronesCagedArpegio({ tonica: 'A', calidad: 'maj7' }, 22))
})

test('las alternativas de las 45 formas usan la misma altura, sin duplicados ni posiciones fuera del diapasón', () => {
  for (const { calidad } of [...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO]) for (const { numero } of FORMAS_CAGED) {
    const base = digitacionOriginal(calidad, numero)
    const aparicion = aparicionEditable(base, 9)
    const visibles = posicionesEditables(base, aparicion.traslado)
    assert.equal(visibles.length, base.flat().length)
    let cantidad = 0
    for (const punto of visibles) for (const alternativa of alternativasDigitacion(base, aparicion.traslado, punto)) {
      assert.ok(alternativa.traste >= 0 && alternativa.traste <= 22)
      assert.equal(alturaDigitacion(punto), alturaDigitacion(alternativa))
      const movida = sustituirPosicion(base, aparicion.traslado, punto, alternativa)
      assert.ok(validarDigitacion(calidad, numero, movida))
      assert.deepEqual(sustituirPosicion(movida, aparicion.traslado, alternativa, punto), base)
      cantidad++
    }
    assert.ok(cantidad > 0, `Forma ${numero} de ${calidad}`)
  }
  assert.equal(sustituirPosicion(original, traslado, origen, { fila: 3, traste: 18 }), original)
  assert.equal(sustituirPosicion(original, traslado, origen, { fila: 1, traste: 23 }), original)
  assert.equal(sustituirPosicion(original, traslado, origen, { fila: 3, traste: 7 }), original)
  assert.equal(sustituirPosicion(original, traslado, origen, origen), original)
  assert.equal(validarDigitacion('7', 5, original.map((fila, i) => i === 2 ? [10] : fila)), false)
  assert.equal(validarDigitacion('7', 5, original.map((fila, i) => i === 2 ? [10, 10] : fila)), false)
  assert.equal(validarDigitacion('7', 5, original.map((fila, i) => i === 2 ? [10, 26] : fila)), false)
})

test('las ventanas, la grafía equivalente y los dos PDF usan la digitación personalizada', () => {
  const a7 = { id: 'arp', tonica: 'A', calidad: '7', escalaReferencia: { tonica: 'D', tipo: 'mayor' } }
  assert.deepEqual(ventanasCagedArpegio(a7, [5], 22, preferencias), [{ desde: 6, hasta: 10 }, { desde: 18, hasta: 22 }])
  const notas = obtenerMarcadoresArpegio(a7)
  const capa = crearCapaReferencia(a7, notas, [5], 22, preferencias)
  assert.deepEqual(capa(6, 'D'), { nota: 'D', esReferencia: true })
  assert.equal(capa(11, 'D'), undefined)
  assert.equal(capa(6, 'C#'), undefined)
  const arpegio = { ...a7, tonica: 'G#', escalaReferencia: { tonica: 'G#', tipo: 'mixolidio' } }
  const equivalente = datosConGrafia(arpegio, 'b')
  assert.deepEqual(patronesCagedArpegio(arpegio, 22, preferencias), patronesCagedArpegio(equivalente, 22, preferencias))
  const vistas = new Map([[a7.id, { patrones: [5], referenciaActiva: true }]])
  const html = imprimirPizarra({ elementos: [{ tipo: 'arpegio', datos: a7 }] }, null, 'vertical', vistas, preferencias)
  const tema = imprimirTema(contenidoTemaPDF({ nombre: 'Tema', notas: guardarNotas({ arpegios: [a7] }) }),
    ['acordes'], 'vertical', vistas, preferencias)
  const svg = texto => texto.match(/<svg viewBox="[^"]+" role="img" aria-label="Arpegio[^]*?<\/svg>/)?.[0]
  assert.ok(svg(html))
  assert.equal(svg(html), svg(tema))
  assert.notEqual(svg(html), svg(imprimirTema(contenidoTemaPDF({ nombre: 'Tema', notas: guardarNotas({ arpegios: [a7] }) }),
    ['acordes'], 'vertical', vistas)))
})
