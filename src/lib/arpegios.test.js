import assert from 'node:assert/strict'
import test from 'node:test'
import { obtenerMarcadoresArpegio } from './arpegios.js'
import { clavePosicion, unionPatronesCaged } from './caged.js'
import { patronesCagedArpegio, ventanasCagedArpegio } from './cagedArpegios.js'
import { NOTAS } from './escalas.js'
import { imprimirPizarra } from './impresionPDF.js'
import { reordenarGrupo } from './ordenTarjetas.js'
import { guardarPizarra, leerPizarra, ponerElemento, reiniciarTransposicionPizarra, TIPOS_DIAPASON_PIZARRA, transponerPizarra } from './pizarra.js'

const casos = [
  ['', [0, 4, 7], ['A', 'C#', 'E'], ['1', '3', '5']],
  ['m', [0, 3, 7], ['A', 'C', 'E'], ['1', '♭3', '5']],
  ['dim', [0, 3, 6], ['A', 'C', 'Eb'], ['1', '♭3', '♭5']],
  ['aug', [0, 4, 8], ['A', 'C#', 'E#'], ['1', '3', '♯5']],
  ['7', [0, 4, 7, 10], ['A', 'C#', 'E', 'G'], ['1', '3', '5', '♭7']],
  ['maj7', [0, 4, 7, 11], ['A', 'C#', 'E', 'G#'], ['1', '3', '5', '7']],
  ['m7', [0, 3, 7, 10], ['A', 'C', 'E', 'G'], ['1', '♭3', '5', '♭7']],
  ['m7b5', [0, 3, 6, 10], ['A', 'C', 'Eb', 'G'], ['1', '♭3', '♭5', '♭7']],
  ['dim7', [0, 3, 6, 9], ['A', 'C', 'Eb', 'Gb'], ['1', '♭3', '♭5', '♭♭7']],
]

// Afinación esperada de 1ª a 6ª, separada del cálculo de producción.
const abiertas = [4, 11, 7, 2, 9, 4]

test('los nueve tipos de arpegio mantienen grafía, fórmula y función diatónica en las doce fundamentales', () => {
  for (const [calidad, semitonos, nombres, grados] of casos) {
    assert.deepEqual([...obtenerMarcadoresArpegio({ tonica: 'A', calidad }).values()].map(nota => nota.nota), nombres)
    for (const [raiz, tonica] of NOTAS.entries()) {
      const marcadores = obtenerMarcadoresArpegio({ tonica, calidad })
      assert.deepEqual([...marcadores.keys()], semitonos.map(intervalo => NOTAS[(raiz + intervalo) % 12]))
      assert.deepEqual([...marcadores.values()].map(nota => nota.intervalo), grados)
      assert.deepEqual([...marcadores.values()].map(nota => nota.grado), [1, 3, 5, 7].slice(0, grados.length))
      assert.deepEqual([...marcadores.values()].filter(nota => nota.esTonica).map(nota => nota.nota), [tonica])
    }
  }
})

test('las cinco formas cubren el mapa completo por cuerda y traste y se transportan sin cambiar de número', () => {
  for (const [calidad] of casos) {
    const referencia = patronesCagedArpegio({ tonica: 'C', calidad }, 11)
    for (const [traslado, tonica] of NOTAS.entries()) {
      const arpegio = { tonica, calidad }
      const acordes = obtenerMarcadoresArpegio(arpegio)
      const patrones = patronesCagedArpegio(arpegio)
      assert.deepEqual([...patrones.keys()], [1, 2, 3, 4, 5])
      for (const [numero, posiciones] of patrones) {
        const esperado = new Set()
        for (const posicion of referencia.get(numero)) {
          const [cuerda, traste] = posicion.split(':').map(Number)
          const base = (traste + traslado) % 12
          esperado.add(clavePosicion(cuerda, base))
          if (base + 12 <= 15) esperado.add(clavePosicion(cuerda, base + 12))
        }
        assert.deepEqual(posiciones, esperado, `${tonica}${calidad} · forma ${numero}`)
        const notasForma = new Set([...posiciones].map(posicion => {
          const [cuerda, traste] = posicion.split(':').map(Number)
          return NOTAS[(abiertas[cuerda] + traste) % 12]
        }))
        assert.deepEqual(notasForma, new Set(acordes.keys()))
      }
      const union = new Set([...patrones.values()].flatMap(posiciones => [...posiciones]))
      const mapa = abiertas.flatMap((nota, cuerda) => Array.from({ length: 16 }, (_, traste) => traste)
        .filter(traste => acordes.has(NOTAS[(nota + traste) % 12])).map(traste => clavePosicion(cuerda, traste)))
      assert.deepEqual(union, new Set(mapa), `${tonica}${calidad}`)
    }
  }
})

test('A7 reproduce las digitaciones de clase y completa las posiciones graves de la forma A', () => {
  const patrones = patronesCagedArpegio({ tonica: 'A', calidad: '7' })
  const referencias = [
    [9, 12, [[9, 12], [10], [9, 12], [11], [10, 12], [9, 12]]],
    [11, 15, [[12, 15], [14], [12, 14], [11, 14], [12], [12, 15]]],
    [2, 5, [[3, 5], [2, 5], [2], [2, 5], [4], [3, 5]]],
    [4, 8, [[5], [5, 8], [6], [5, 7], [4, 7], [5]]],
    [6, 10, [[9], [8, 10], [6, 9], [7], [7, 10], [9]]],
  ]
  for (const [indice, [desde, hasta, filas]] of referencias.entries()) {
    const posiciones = patrones.get(indice + 1)
    assert.deepEqual(abiertas.map((_, cuerda) => Array.from({ length: hasta - desde + 1 }, (_, i) => i + desde)
      .filter(traste => posiciones.has(clavePosicion(cuerda, traste)))), filas)
  }
  for (const traste of [0, 3, 12, 15]) assert.ok(patrones.get(2).has(clavePosicion(5, traste)))
  for (const traste of [3, 15]) assert.ok(patrones.get(3).has(clavePosicion(5, traste)))
  assert.ok(unionPatronesCaged(patrones, [3, 4]).has(clavePosicion(5, 5)))
  assert.equal(unionPatronesCaged(patrones, []), null)
  assert.equal(unionPatronesCaged(patrones, [1, 2, 3, 4, 5]), null)
})

test('G#maj7 conserva el registro en las nuevas posiciones de la séptima y los anclajes de la forma G', () => {
  const arpegio = { tonica: 'G#', calidad: 'maj7' }
  const patrones = patronesCagedArpegio(arpegio, 22)
  const filas = (patron, desde, hasta) => abiertas.map((_, cuerda) => Array.from({ length: hasta - desde + 1 }, (_, i) => i + desde)
    .filter(traste => patrones.get(patron).has(clavePosicion(cuerda, traste))))
  assert.deepEqual(filas(2, 10, 15), [[11, 15], [13], [12, 13], [10, 13], [10, 11], [11]])
  assert.deepEqual(filas(3, 12, 16), [[15, 16], [13, 16], [12, 13], [13], [15], [15, 16]])
  assert.deepEqual(ventanasCagedArpegio(arpegio, [2, 3], 22),
    [{ desde: 0, hasta: 3 }, { desde: 10, hasta: 15 }, { desde: 22, hasta: 22 },
      { desde: 0, hasta: 4 }, { desde: 12, hasta: 16 }])
})

test('las apariciones de arpegios conservan la extensión esperada, el recorrido, las tónicas y la cobertura a 22 trastes', () => {
  const rangos = [
    [[0, 3], [2, 5], [5, 8], [7, 10], [9, 13]],
    [[11, 15], [1, 5], [4, 8], [6, 10], [10, 13]],
    [[11, 15], [1, 5], [4, 8], [6, 10], [9, 13]],
    [[0, 4], [2, 6], [5, 9], [7, 11], [9, 13]],
    [[0, 3], [2, 6], [5, 8], [7, 11], [9, 13]],
    [[0, 4], [2, 7], [4, 8], [7, 10], [9, 13]],
    [[11, 15], [3, 6], [4, 8], [8, 11], [10, 13]],
    [[11, 15], [2, 6], [4, 8], [7, 11], [9, 13]],
    [[11, 15], [1, 5], [4, 8], [6, 10], [9, 13]],
  ]
  const midi = [64, 59, 55, 50, 45, 40]
  for (const [i, [calidad, intervalos]] of casos.entries()) for (const [raiz, tonica] of NOTAS.entries()) {
    const arpegio = { tonica, calidad }
    const patrones = patronesCagedArpegio(arpegio, 22)
    const mayor = patronesCagedArpegio({ tonica, calidad: '' }, 22)
    const clases = new Set(intervalos.map(intervalo => (raiz + intervalo) % 12))
    const esTonica = coordenada => {
      const [cuerda, traste] = coordenada.split(':').map(Number)
      return (midi[cuerda] + traste) % 12 === raiz
    }
    const mapa = new Set()
    const union = new Set()
    for (const [numero, posiciones] of patrones) {
      const [desde, hasta] = rangos[i][numero - 1]
      const contexto = `${tonica}${calidad} · ${numero}`
      assert.deepEqual([...posiciones].filter(esTonica).sort(), [...mayor.get(numero)].filter(esTonica).sort(), contexto)
      let completas = 0
      for (let salto = raiz - 24; salto <= 22 - desde; salto += 12) {
        const inicio = desde + salto, fin = hasta + salto
        if (inicio < 0 || fin > 22) continue
        completas++
        const filas = midi.map((_, cuerda) => Array.from({ length: fin - inicio + 1 }, (_, k) => inicio + k)
          .filter(traste => posiciones.has(clavePosicion(cuerda, traste))))
        assert.ok(filas.every(fila => fila.length && fila.length <= 2 && fila.at(-1) - fila[0] <= 4), contexto)
        assert.deepEqual([Math.min(...filas.flat()), Math.max(...filas.flat())], [inicio, fin], contexto)
        const ordenadas = filas.map((fila, cuerda) => fila.map(traste => midi[cuerda] + traste)).reverse().flat()
        const esperadas = Array.from({ length: ordenadas.at(-1) - ordenadas[0] + 1 }, (_, k) => ordenadas[0] + k)
          .filter(altura => clases.has(altura % 12))
        assert.deepEqual(ordenadas, esperadas, contexto)
      }
      assert.ok(completas > 0, contexto)
      for (const pos of posiciones) union.add(pos)
    }
    for (const [cuerda, nota] of midi.entries()) for (let traste = 0; traste <= 22; traste++) {
      if (clases.has((nota + traste) % 12)) mapa.add(clavePosicion(cuerda, traste))
    }
    assert.deepEqual(union, mapa)
  }
})

test('la pizarra mantiene IDs, orden entre diagramas y calidad al editar, transportar y recuperar', () => {
  const historica = { version: 1, elementos: [{ tipo: 'escala', datos: { id: 'esc', tonica: 'B', tipo: 'menor', orden: 0 } }] }
  let texto = JSON.stringify(historica)
  const storage = { setItem: (_, valor) => { texto = valor }, getItem: () => texto }
  assert.deepEqual(leerPizarra(storage), historica)
  const conAcorde = ponerElemento(historica, 'acorde', { id: 'ac', nombre: 'C' })
  const conArpegio = ponerElemento(conAcorde, 'arpegio', { id: 'arp', tonica: 'A', calidad: '7' })
  const duplicado = ponerElemento(conArpegio, 'arpegio', { tonica: 'A', calidad: '7' })
  const idNuevo = duplicado.elementos.at(-1).datos.id
  assert.notEqual(idNuevo, 'arp')
  const editada = ponerElemento(duplicado, 'arpegio', { id: idNuevo, tonica: 'F#', calidad: 'm7b5', patronesDestacados: [1] })
  const orden = [editada.elementos[3], editada.elementos[0], editada.elementos[2]].map(e => e.datos)
  const ordenada = { ...editada, elementos: reordenarGrupo(editada.elementos, TIPOS_DIAPASON_PIZARRA, orden) }
  assert.deepEqual(ordenada.elementos.map(({ datos }) => datos.id), [idNuevo, 'ac', 'esc', 'arp'])
  const subida = transponerPizarra(ordenada, 1)
  guardarPizarra(storage, subida)
  const reabierta = leerPizarra(storage)
  assert.deepEqual(reabierta, subida)
  assert.deepEqual(reabierta.elementos[0].datos, { id: idNuevo, tonica: 'G', calidad: 'm7b5' })
  assert.deepEqual(reabierta.elementos[3].datos, { id: 'arp', tonica: 'Bb', calidad: '7' })
  assert.deepEqual(reiniciarTransposicionPizarra(reabierta).elementos[3], ordenada.elementos[3])
})

test('el PDF reconstruye los arpegios guardados y conserva el orden mixto de los diapasones', () => {
  const pizarra = { version: 1, elementos: [
    { tipo: 'arpegio', datos: { id: 'arp1', tonica: 'A', calidad: 'dim7' } },
    { tipo: 'escala', datos: { id: 'esc', tonica: 'B', tipo: 'menor', orden: 0 } },
    { tipo: 'arpegio', datos: { id: 'arp2', tonica: 'A', calidad: 'aug' } },
  ] }
  const html = imprimirPizarra(leerPizarra({ getItem: () => JSON.stringify(pizarra) }), { titulo: 'Práctica' })
  assert.match(html, /<h2>Escalas y arpegios<\/h2>/)
  assert.ok(html.indexOf('Arpegio · Adim7') < html.indexOf('Bm · Eólico'))
  assert.ok(html.indexOf('Bm · Eólico') < html.indexOf('Arpegio · Aaug'))
  assert.match(html, /Composición: A · C · Eb · Gb \(1 · ♭3 · ♭5 · ♭♭7\)/)
  assert.match(html, /Composición: A · C# · E# \(1 · 3 · ♯5\)/)
  assert.doesNotMatch(html.slice(html.indexOf('<main')), /Patrones CAGED|<button/)
})
