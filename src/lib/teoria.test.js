import test from 'node:test'
import assert from 'node:assert/strict'
import { alturaAbsoluta, transponerAltura, alteracionIntervalo, claseDeNota } from './teoria/notas.js'
import { componerEscala } from './teoria/escalas.js'
import { componerAcorde, componerArpegio, transponerAcorde } from './teoria/acordes.js'
import { analizarCifrado, interpretarAcorde } from './analisisAcordes.js'
import { RAICES_ACORDES, SUFIJOS_ACORDES } from './catalogoAcordes.js'
import { obtenerMarcadoresEscala, TIPOS_ESCALA } from './escalas.js'

test('la conversión escrita y de concierto conserva altura y letra al cruzar una octava', () => {
  const escrita = { nota: 'C', octava: 4 }
  const concierto = transponerAltura(escrita, { pasos: -1, semitonos: -2 })
  assert.deepEqual(concierto, { nota: 'Bb', octava: 3 })
  assert.deepEqual(transponerAltura(concierto, { pasos: 1, semitonos: 2 }), escrita)
  assert.equal(alturaAbsoluta(escrita), 60)
  assert.equal(alturaAbsoluta({ nota: 'B#', octava: 3 }), 60)
  assert.equal(alturaAbsoluta({ nota: 'Cb', octava: 4 }), 59)
  assert.deepEqual(transponerAltura(escrita, { pasos: 0, semitonos: 1 }), { nota: 'C#', octava: 4 })
  assert.deepEqual(transponerAltura(escrita, { pasos: 1, semitonos: 1 }), { nota: 'Db', octava: 4 })
})

test('grados compuestos, grafías dobles e inversiones con bajo explícito', () => {
  assert.equal(alteracionIntervalo(9, 13), -1)
  assert.equal(alteracionIntervalo(11, 18), 1)
  assert.equal(alteracionIntervalo(13, 21), 0)
  assert.deepEqual(componerArpegio('C', 'dim7').map(n => n.nombre), ['C', 'Eb', 'Gb', 'Bbb'])
  assert.deepEqual(componerEscala('G#', 'mayor').map(n => n.nombre), ['G#', 'A#', 'B#', 'C#', 'D#', 'E#', 'F##'])
  assert.equal(analizarCifrado('Do/Mi').inversion, 1)
  assert.equal(analizarCifrado('C/G').inversion, 2)
  assert.equal(analizarCifrado('C7/A#').inversion, 3)
  assert.equal(analizarCifrado('C/D').inversion, null)
  assert.deepEqual(transponerAcorde(analizarCifrado('Re/Fa♯'), 2), componerAcorde('E', '', 'G#'))
})

test('los adaptadores conservan las grafías y las bases de grado de las 21 raíces', () => {
  for (const raiz of RAICES_ACORDES) {
    for (const { valor } of TIPOS_ESCALA) {
      const notas = componerEscala(raiz, valor)
      const marcadores = [...obtenerMarcadoresEscala(raiz, valor).values()]
      assert.deepEqual(marcadores.map(m => [m.nota, m.grado]), notas.map(n => [n.nombre, n.grado]))
    }
    for (const calidad of SUFIJOS_ACORDES) {
      const acorde = componerAcorde(raiz, calidad)
      const anterior = interpretarAcorde(raiz + calidad)
      assert.deepEqual(anterior.notas.map(n => [n.nombre, n.grado + 1, n.intervalo]),
        acorde.notas.map(n => [n.nombre, n.grado, n.semitonos]))
      for (const nota of acorde.notas) {
        assert.equal(nota.clase, (claseDeNota(raiz) + nota.semitonos) % 12)
      }
    }
  }
})
