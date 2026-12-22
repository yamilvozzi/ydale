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
const filasEnRango = (posiciones, desde, hasta) => abiertas.map((_, cuerda) =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i)
    .filter(traste => posiciones.has(clavePosicion(cuerda, traste))))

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
    [7, 11, [[9], [8, 10], [9], [7, 11], [7, 10], [9]]],
  ]
  for (const [indice, [desde, hasta, filas]] of referencias.entries()) {
    assert.deepEqual(filasEnRango(patrones.get(indice + 1), desde, hasta), filas)
  }
  for (const traste of [0, 3, 12, 15]) assert.ok(patrones.get(2).has(clavePosicion(5, traste)))
  for (const traste of [3, 15]) assert.ok(patrones.get(3).has(clavePosicion(5, traste)))
  assert.ok(unionPatronesCaged(patrones, [3, 4]).has(clavePosicion(5, 5)))
  assert.equal(unionPatronesCaged(patrones, []), null)
  assert.equal(unionPatronesCaged(patrones, [1, 2, 3, 4, 5]), null)
})

test('G#maj7 usa la forma A compacta y conserva el dibujo convencional de la forma G', () => {
  const arpegio = { tonica: 'G#', calidad: 'maj7' }
  const patrones = patronesCagedArpegio(arpegio, 22)
  assert.deepEqual(filasEnRango(patrones.get(2), 10, 15), [[11], [13], [12, 13], [10, 13], [10, 11], [11]])
  assert.deepEqual(filasEnRango(patrones.get(3), 12, 17), [[15, 16], [13, 16], [13], [13, 17], [15], [15, 16]])
  assert.deepEqual(ventanasCagedArpegio(arpegio, [2, 3], 22),
    [{ desde: 0, hasta: 1 }, { desde: 10, hasta: 13 }, { desde: 22, hasta: 22 },
      { desde: 1, hasta: 5 }, { desde: 13, hasta: 17 }])
  const combinadas = unionPatronesCaged(patrones, [2, 3])
  assert.deepEqual(combinadas, new Set([...patrones.get(2), ...patrones.get(3)]))
  // El F## agudo de primera cuerda se estudia en la forma G.
  assert.ok(!patrones.get(2).has(clavePosicion(0, 15)) && combinadas.has(clavePosicion(0, 15)))
})

// Coordenadas aprobadas en Do. Las filas van de 6.ª a 1.ª y
// cada lista sigue el orden de las formas C, A, G, E y D.
const digitacionesEnDo = {
  '': [
    '0,3 / 3 / 2 / 0 / 1 / 0,3',
    '3 / 3 / 2,5 / 5 / 5 / 3',
    '8 / 7 / 5 / 5 / 5,8 / 8',
    '8 / 7,10 / 10 / 9 / 8 / 8',
    '12 / 10 / 10 / 9,12 / 13 / 12',
  ],
  m: [
    '-1,3 / 3 / 1 / 0 / 1 / -1,3',
    '3 / 3,6 / 5 / 5 / 4 / 3',
    '8 / 6 / 5 / 5,8 / 8 / 8',
    '8,11 / 10 / 10 / 8 / 8 / 8',
    '11 / 10 / 10,13 / 12 / 13 / 11',
  ],
  dim: [
    '-1,2 / 3 / 1 / -1 / 1 / -1,2',
    '2 / 3 / 1,4 / 5 / 4 / 2',
    '8 / 6 / 4 / 5,8 / 7 / 8',
    '8 / 6,9 / 10 / 8 / 7 / 8',
    '11 / 9 / 10,13 / 11 / 13 / 11',
  ],
  aug: [
    '0,4 / 3 / 2 / 1 / 1 / 0,4',
    '4 / 3 / 2,6 / 5 / 5 / 4',
    '8 / 7 / 6 / 5 / 5,9 / 8',
    '8 / 7,11 / 10 / 9 / 9 / 8',
    '12 / 11 / 10 / 9,13 / 13 / 12',
  ],
  '7': [
    '0,3 / 1,3 / 2 / 0,3 / 1 / 0,3',
    '3,6 / 3 / 2,5 / 3,5 / 5 / 3,6',
    '6,8 / 7 / 5,8 / 5 / 5,8 / 6,8',
    '8 / 7,10 / 8,10 / 9 / 8,11 / 8',
    '12 / 10,13 / 10,14 / 12 / 11,13 / 12',
  ],
  maj7: [
    '0,3 / 2,3 / 2 / 0 / 0,1 / 0,3',
    '3 / 2,3 / 2,5 / 4,5 / 5 / 3',
    '7,8 / 7 / 5,9 / 5 / 5,8 / 7,8',
    '8 / 7,10 / 9,10 / 9 / 8 / 7,8',
    '12 / 10 / 9,10 / 9,12 / 12,13 / 12',
  ],
  m7: [
    '-1,3 / 1,3 / 1 / 0,3 / 1 / -1,3',
    '3,6 / 3,6 / 5 / 3,5 / 4 / 3,6',
    '6,8 / 6 / 5,8 / 5,8 / 8 / 6,8',
    '8,11 / 10 / 8,10 / 8 / 8,11 / 8',
    '11 / 10,13 / 10,13 / 12 / 11,13 / 11',
  ],
  m7b5: [
    '-1,2 / 1,3 / 1 / -1,3 / 1 / -1,2',
    '2,6 / 3,6 / 4 / 3,5 / 4 / 2,6',
    '6,8 / 6 / 4,8 / 5,8 / 7 / 6,8',
    '8,11 / 9 / 8,10 / 8,11 / 11 / 8',
    '11 / 9,13 / 10,13 / 11 / 11,13 / 11',
  ],
  dim7: [
    '-1,2 / 0,3 / 1 / -1,2 / 1 / -1,2',
    '2,5 / 3 / 1,4 / 2,5 / 4 / 2,5',
    '5,8 / 6 / 4,7 / 5,8 / 7 / 5,8',
    '8,11 / 9,12 / 10 / 8,11 / 10 / 8',
    '11 / 9,12 / 10,13 / 11 / 10,13 / 11',
  ],
}

const grafiasPorClase = [
  ['C', 'B#'], ['C#', 'Db'], ['D'], ['D#', 'Eb'], ['E', 'Fb'], ['F', 'E#'],
  ['F#', 'Gb'], ['G'], ['G#', 'Ab'], ['A'], ['A#', 'Bb'], ['B', 'Cb'],
]

test('las 45 digitaciones conservan sus coordenadas, tónicas, recorrido y ventanas a 22 trastes', () => {
  const midi = [64, 59, 55, 50, 45, 40]
  for (const [calidad, intervalos] of casos) {
    const formas = digitacionesEnDo[calidad].map(forma => forma.split(' / ').reverse()
      .map(fila => fila.split(',').map(Number)))

    for (const [raiz, grafias] of grafiasPorClase.entries()) for (const tonica of grafias) {
      const arpegio = { tonica, calidad }
      const patrones = patronesCagedArpegio(arpegio, 22)
      const mayor = patronesCagedArpegio({ tonica, calidad: '' }, 22)
      const clases = new Set(intervalos.map(intervalo => (raiz + intervalo) % 12))
      const esTonica = coordenada => {
        const [cuerda, traste] = coordenada.split(':').map(Number)
        return (midi[cuerda] + traste) % 12 === raiz
      }
      const union = new Set()

      for (const [numero, posiciones] of patrones) {
        const forma = formas[numero - 1]
        const desde = Math.min(...forma.flat())
        const hasta = Math.max(...forma.flat())
        const contexto = `${tonica}${calidad} · patrón ${numero}`
        const coordenadas = new Set()
        const ventanas = []
        let completas = 0

        for (let salto = raiz - 24; salto <= 22 - desde; salto += 12) {
          const inicio = desde + salto, fin = hasta + salto
          if (fin < 0) continue
          ventanas.push({ desde: Math.max(0, inicio), hasta: Math.min(22, fin) })
          forma.forEach((fila, cuerda) => {
            for (const traste of fila.map(base => base + salto)) {
              if (traste >= 0 && traste <= 22) coordenadas.add(clavePosicion(cuerda, traste))
            }
          })
          if (inicio < 0 || fin > 22) continue
          completas++
          const alturas = filasEnRango(posiciones, inicio, fin)
            .map((fila, cuerda) => fila.map(traste => midi[cuerda] + traste)).reverse().flat()
          assert.ok(alturas.length > 0, contexto)
          const recorrido = Array.from({ length: alturas.at(-1) - alturas[0] + 1 }, (_, i) => alturas[0] + i)
            .filter(altura => clases.has(altura % 12))
          assert.deepEqual(alturas, recorrido, contexto)
        }

        assert.ok(completas > 0, contexto)
        assert.deepEqual(posiciones, coordenadas, contexto)
        assert.deepEqual(ventanasCagedArpegio(arpegio, [numero], 22), ventanas, contexto)
        assert.deepEqual(new Set([...posiciones].filter(esTonica)), new Set([...mayor.get(numero)].filter(esTonica)), contexto)
        for (const posicion of posiciones) union.add(posicion)
      }

      const mapa = new Set()
      for (const [cuerda, nota] of midi.entries()) for (let traste = 0; traste <= 22; traste++) {
        if (clases.has((nota + traste) % 12)) mapa.add(clavePosicion(cuerda, traste))
      }
      assert.deepEqual(union, mapa, `${tonica}${calidad}`)
    }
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
