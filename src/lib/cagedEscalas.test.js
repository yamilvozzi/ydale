import assert from 'node:assert/strict'
import test from 'node:test'
import { clavePosicion, FORMAS_CAGED, ubicarPatronesCaged, unionPatronesCaged } from './caged.js'
import { patronesCagedEscala } from './cagedEscalas.js'
import { NOTAS, TIPOS_ESCALA, obtenerMarcadoresEscala } from './escalas.js'

// Afinación de referencia independiente, de la sexta a la primera.
const MIDI = [40, 45, 50, 55, 59, 64]
const coordenadas = posiciones => [...posiciones].map(posicion => posicion.split(':').map(Number))

function dibujo(tonica, tipo, patron, desde, hasta) {
  const posiciones = patronesCagedEscala(tonica, tipo).get(patron)
  return MIDI.map((_, fila) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i)
    .filter(traste => posiciones.has(clavePosicion(5 - fila, traste))))
}

test('los números CAGED son fijos y las formas mayores contienen sus digitaciones de referencia', () => {
  assert.deepEqual(FORMAS_CAGED.map(({ numero, forma }) => [numero, forma]), [
    [1, 'C'], [2, 'A'], [3, 'G'], [4, 'E'], [5, 'D'],
  ])
  // Los cinco acordes mayores móviles en C, de la sexta a la primera.
  const acordes = [
    [null, 3, 2, 0, 1, 0],
    [null, 3, 5, 5, 5, 3],
    [8, 7, 5, 5, 5, 8],
    [8, 10, 10, 9, 8, 8],
    [null, null, 10, 12, 13, 12],
  ]
  for (const tipo of ['mayor', 'pentatonica_mayor']) {
    const patrones = patronesCagedEscala('C', tipo)
    acordes.forEach((acorde, i) => acorde.forEach((traste, fila) => {
      if (traste !== null) assert.ok(patrones.get(i + 1).has(clavePosicion(5 - fila, traste)), `${tipo} · ${i + 1}`)
    }))
  }
})

test('pentatónica menor de A, pentatónica mayor de C y blues de A forman cajas reconocibles', () => {
  assert.deepEqual(dibujo('A', 'pentatonica_menor', 4, 5, 8),
    [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]])
  assert.deepEqual(dibujo('C', 'pentatonica_mayor', 4, 7, 10),
    [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]])
  assert.deepEqual(dibujo('A', 'blues', 4, 5, 8),
    [[5, 8], [5, 6, 7], [5, 7], [5, 7, 8], [5, 8], [5, 8]])
})

test('Jónico de C, Eólico y Locrio de B y Mixolidio de A conservan el dibujo por cuerda', () => {
  assert.deepEqual(dibujo('C', 'mayor', 1, 0, 4),
    [[0, 1, 3], [0, 2, 3], [0, 2, 3], [0, 2], [0, 1, 3], [0, 1, 3]])
  assert.deepEqual(dibujo('B', 'menor', 4, 6, 10),
    [[7, 9, 10], [7, 9, 10], [7, 9], [6, 7, 9], [7, 8, 10], [7, 9, 10]])
  assert.deepEqual(dibujo('B', 'locrio', 4, 5, 10),
    [[7, 8, 10], [7, 8, 10], [7, 9], [5, 7, 9], [6, 8, 10], [7, 8, 10]])
  // Incluye el séptimo grado en ambas cuerdas E por debajo de la primera tónica.
  assert.deepEqual(dibujo('A', 'mixolidio', 4, 3, 7),
    [[3, 5, 7], [4, 5, 7], [4, 5, 7], [4, 6, 7], [5, 7], [3, 5, 7]])
})

test('cada forma conserva sus notas, cuerdas y número al transportarse por las doce tónicas', () => {
  for (const { valor: tipo } of TIPOS_ESCALA) {
    const referencia = patronesCagedEscala('C', tipo, 11)
    for (const [traslado, tonica] of NOTAS.entries()) {
      const notas = obtenerMarcadoresEscala(tonica, tipo)
      const patrones = patronesCagedEscala(tonica, tipo)
      assert.equal(patrones.size, 5)
      for (const [numero, posiciones] of patrones) {
        const alturas = new Set()
        const esperadas = coordenadas(referencia.get(numero)).flatMap(([cuerda, traste]) => {
          const primero = (traste + traslado) % 12
          const octava = primero + 12
          return octava <= 15 ? [clavePosicion(cuerda, primero), clavePosicion(cuerda, octava)] : [clavePosicion(cuerda, primero)]
        })
        assert.deepEqual(posiciones, new Set(esperadas))
        for (const [cuerda, traste] of coordenadas(posiciones)) {
          alturas.add(NOTAS[(MIDI[5 - cuerda] + traste) % 12])
        }
        assert.deepEqual(alturas, new Set(notas.keys()), `${tonica} ${tipo} · ${numero}`)
      }
    }
  }
  assert.deepEqual(patronesCagedEscala('Gb', 'locrio'), patronesCagedEscala('F#', 'locrio'))
})

test('las posiciones parciales conservan la cuerda al aire y llegan hasta el traste 15', () => {
  const patrones = patronesCagedEscala('C', 'mayor')
  assert.ok(patrones.get(5).has(clavePosicion(5, 0))) // E de la forma D al bajar una octava
  assert.ok(patrones.get(1).has(clavePosicion(5, 15)))
  assert.ok(patrones.get(2).has(clavePosicion(4, 15)))
  assert.ok(patrones.get(5).has(clavePosicion(1, 1))) // Tónica de esa misma forma D

  const plantilla = Object.fromEntries(FORMAS_CAGED.map(({ forma }) => [forma, [[-1, 0, 3], [], [], [], [], []]]))
  assert.deepEqual(ubicarPatronesCaged('C', plantilla).get(1), new Set(['5:11', '5:0', '5:12', '5:3', '5:15']))
  assert.deepEqual(ubicarPatronesCaged('C', plantilla, 0).get(1), new Set(['5:0']))
})

test('las selecciones parciales unen posiciones compartidas y con cero o cinco se ve toda la escala', () => {
  const patrones = patronesCagedEscala('A', 'pentatonica_menor')
  assert.equal(unionPatronesCaged(patrones, []), null)
  assert.equal(unionPatronesCaged(patrones, [1, 2, 3, 4, 5]), null)
  const compartida = clavePosicion(5, 8)
  assert.ok(patrones.get(4).has(compartida) && patrones.get(5).has(compartida))
  assert.ok(unionPatronesCaged(patrones, [4, 5]).has(compartida))
  assert.ok(unionPatronesCaged(patrones, [5]).has(compartida))
  assert.ok(!unionPatronesCaged(patrones, [5]).has(clavePosicion(5, 5)))
})
