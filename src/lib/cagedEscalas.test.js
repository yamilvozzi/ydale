import assert from 'node:assert/strict'
import test from 'node:test'
import { clavePosicion, FORMAS_CAGED, ubicarPatronesCaged, unionPatronesCaged } from './caged.js'
import { patronesCagedEscala } from './cagedEscalas.js'
import { NOTAS, TIPOS_ESCALA, TRASTES_DIAPASON_COMPLETO, obtenerMarcadoresEscala } from './escalas.js'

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
  assert.deepEqual(dibujo('B', 'locrio', 4, 7, 10),
    [[7, 8, 10], [7, 8, 10], [7, 9, 10], [7, 9, 10], [8, 10], [7, 8, 10]])
  assert.deepEqual(dibujo('A', 'mixolidio', 4, 4, 8),
    [[5, 7], [4, 5, 7], [4, 5, 7], [4, 6, 7], [5, 7, 8], [5, 7]])
})

test('Do frigio redistribuye los Db y conserva sus alturas en las formas G y E', () => {
  assert.equal(MIDI[1] + 4, MIDI[0] + 9)
  assert.equal(MIDI[3] + 6, MIDI[2] + 11)
  // La forma G completa añade también Db en la primera cuerda.
  assert.deepEqual(dibujo('C', 'frigio', 3, 4, 9),
    [[6, 8, 9], [6, 8], [5, 6, 8], [5, 6, 8], [6, 8, 9], [6, 8, 9]])
  assert.deepEqual(dibujo('C', 'frigio', 4, 6, 11),
    [[8, 9, 11], [8, 10, 11], [8, 10, 11], [8, 10], [8, 9, 11], [8, 9, 11]])
})

test('cada aparición modal conserva las tónicas CAGED, el recorrido y la extensión previstos por la auditoría', () => {
  const extensiones = {
    dorico: [[0, 4], [2, 6], [5, 8], [7, 11], [10, 13]],
    frigio: [[0, 4], [3, 6], [5, 9], [8, 11], [10, 14]],
    lidio: [[11, 15], [2, 5], [4, 8], [7, 10], [9, 13]],
    mixolidio: [[0, 3], [2, 6], [5, 8], [7, 11], [9, 13]],
    locrio: [[1, 4], [3, 7], [5, 9], [8, 11], [10, 14]],
  }
  const max = TRASTES_DIAPASON_COMPLETO
  const esTonica = (cuerda, traste, clase) => (MIDI[5 - cuerda] + traste) % 12 === clase
  for (const [tipo, rangos] of Object.entries(extensiones)) {
    for (const [clase, tonica] of NOTAS.entries()) {
      const patrones = patronesCagedEscala(tonica, tipo, max)
      const jónico = patronesCagedEscala(tonica, 'mayor', max)
      const notas = obtenerMarcadoresEscala(tonica, tipo)
      const union = new Set()
      for (const [numero, posiciones] of patrones) {
        const [desde, hasta] = rangos[numero - 1]
        const context = `${tonica} ${tipo} · ${numero}`
        const anclajes = dibujo('C', tipo, numero, desde, hasta)
        assert.deepEqual(
          new Set([...posiciones].filter(pos => esTonica(...pos.split(':').map(Number), clase))),
          new Set([...jónico.get(numero)].filter(pos => esTonica(...pos.split(':').map(Number), clase))), context,
        )
        const esperado = new Set()
        let completas = 0
        for (let salto = clase - 24; salto <= max - desde; salto += 12) {
          const filas = anclajes.map(fila => fila.map(traste => traste + salto))
          filas.forEach((fila, i) => fila.filter(traste => traste >= 0 && traste <= max)
            .forEach(traste => esperado.add(clavePosicion(5 - i, traste))))
          const inicio = desde + salto, fin = hasta + salto
          if (inicio < 0 || fin > max) continue
          completas++
          const trastes = filas.flat()
          assert.deepEqual([Math.min(...trastes), Math.max(...trastes)], [inicio, fin], context)
          assert.ok(fin - inicio <= 4, context)
          assert.ok(filas.every(fila => fila.length > 0 && fila.length <= 3 && fila.at(-1) - fila[0] <= 3), context)
          const alturas = filas.flatMap((fila, i) => fila.map(traste => MIDI[i] + traste))
          const recorrido = Array.from({ length: alturas.at(-1) - alturas[0] + 1 }, (_, i) => alturas[0] + i)
            .filter(altura => notas.has(NOTAS[altura % 12]))
          assert.deepEqual(alturas, recorrido, context)
        }
        assert.ok(completas > 0, context)
        assert.deepEqual(posiciones, esperado, context)
        for (const posicion of posiciones) union.add(posicion)
      }
      const mapa = MIDI.flatMap((nota, i) => Array.from({ length: max + 1 }, (_, traste) => traste)
        .filter(traste => notas.has(NOTAS[(nota + traste) % 12])).map(traste => clavePosicion(5 - i, traste)))
      assert.deepEqual(union, new Set(mapa), `${tonica} ${tipo}`)
    }
  }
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
