import assert from 'node:assert/strict'
import test from 'node:test'
import { obtenerMarcadoresArpegio } from './arpegios.js'
import { clavePosicion, unionPatronesCaged } from './caged.js'
import { patronesCagedArpegio, ventanasCagedArpegio } from './cagedArpegios.js'
import { patronesCagedEscala } from './cagedEscalas.js'
import { AFINACION, CANTIDAD_TRASTES, NOTAS, TRASTES_DIAPASON_COMPLETO, notaEnTraste, obtenerMarcadoresEscala } from './escalas.js'
import { contenidoTemaPDF, imprimirPizarra, imprimirTema } from './impresionPDF.js'
import { crearCapaReferencia } from './referenciaArpegio.js'

const arpegio = { id: 'arpegio-a7', tonica: 'A', calidad: '7', escalaReferencia: { tonica: 'D', tipo: 'mayor' } }

test('los trastes 16 a 22 mantienen la afinación estándar y repiten nota e intervalo de su octava anterior', () => {
  const esperadas = [
    ['G#', 'A', 'A#', 'B', 'C', 'C#', 'D'],
    ['D#', 'E', 'F', 'F#', 'G', 'G#', 'A'],
    ['B', 'C', 'C#', 'D', 'D#', 'E', 'F'],
    ['F#', 'G', 'G#', 'A', 'A#', 'B', 'C'],
    ['C#', 'D', 'D#', 'E', 'F', 'F#', 'G'],
    ['G#', 'A', 'A#', 'B', 'C', 'C#', 'D'],
  ]
  const escala = obtenerMarcadoresEscala('A', 'blues')
  const notasA7 = obtenerMarcadoresArpegio(arpegio)
  for (const [cuerda, abierta] of AFINACION.entries()) {
    for (let traste = 16; traste <= 22; traste++) {
      const nota = notaEnTraste(abierta, traste)
      const anterior = notaEnTraste(abierta, traste - 12)
      assert.equal(nota, esperadas[cuerda][traste - 16])
      for (const marcadores of [escala, notasA7]) {
        assert.deepEqual(marcadores.get(nota), marcadores.get(anterior))
      }
    }
  }
  assert.equal(escala.get(notaEnTraste('A', 18)).intervalo, '♭5')
  assert.equal(notasA7.get(notaEnTraste('E', 21)).intervalo, '3')
})

test('los rangos de 15 y 22 conservan las mismas posiciones bajas y recortan las octavas por celda', () => {
  for (const tonica of NOTAS) {
    for (const calcular of [
      max => patronesCagedEscala(tonica, 'menor', max),
      max => patronesCagedArpegio({ tonica, calidad: '7' }, max),
    ]) {
      const corto = calcular(CANTIDAD_TRASTES)
      const completo = calcular(TRASTES_DIAPASON_COMPLETO)
      for (const [patron, posiciones] of completo) {
        const hasta15 = [...posiciones].filter(posicion => Number(posicion.split(':')[1]) <= 15)
        assert.deepEqual(new Set(hasta15), corto.get(patron))
        assert.ok([...posiciones].every(posicion => Number(posicion.split(':')[1]) <= 22))
      }
      assert.equal(unionPatronesCaged(completo, []), null)
      assert.equal(unionPatronesCaged(completo, [1, 2, 3, 4, 5]), null)
    }
  }
  const escala = patronesCagedEscala('A', 'pentatonica_menor', TRASTES_DIAPASON_COMPLETO)
  assert.ok(escala.get(4).has(clavePosicion(5, 5)) && escala.get(4).has(clavePosicion(5, 17)))
  assert.ok(escala.get(4).has(clavePosicion(5, 20)))
  const c7 = patronesCagedArpegio({ tonica: 'C', calidad: '7' }, TRASTES_DIAPASON_COMPLETO)
  const fragmentoD = [...c7.get(5)].filter(posicion => Number(posicion.split(':')[1]) >= 21)
  assert.deepEqual(new Set(fragmentoD), new Set(['4:22', '3:22', '2:21']))
})

test('la escala de referencia sigue las octavas completas y parciales del arpegio ampliado', () => {
  assert.deepEqual(ventanasCagedArpegio(arpegio, [4], TRASTES_DIAPASON_COMPLETO),
    [{ desde: 4, hasta: 8 }, { desde: 16, hasta: 20 }])
  const c7 = { tonica: 'C', calidad: '7' }
  assert.deepEqual(ventanasCagedArpegio(c7, [5], TRASTES_DIAPASON_COMPLETO),
    [{ desde: 0, hasta: 1 }, { desde: 9, hasta: 13 }, { desde: 21, hasta: 22 }])
  const notas = obtenerMarcadoresArpegio(arpegio)
  const corto = crearCapaReferencia(arpegio, notas, [4], CANTIDAD_TRASTES)
  const completo = crearCapaReferencia(arpegio, notas, [4], TRASTES_DIAPASON_COMPLETO)
  assert.equal(corto(19, 'B'), undefined)
  assert.deepEqual(completo(19, 'B'), { nota: 'B', esReferencia: true })
  assert.equal(completo(19, 'A'), undefined)
  assert.equal(completo(21, 'B'), undefined)
  const sinFiltro = crearCapaReferencia(arpegio, notas, [], TRASTES_DIAPASON_COMPLETO)
  assert.deepEqual(sinFiltro(22, 'D'), { nota: 'D', esReferencia: true })
  assert.equal(sinFiltro(23, 'D'), undefined)
})

test('los PDF de Pizarra y Repertorio muestran los 22 trastes y los puntos en los espacios correctos', () => {
  const escala = { tonica: 'A', tipo: 'mayor' }
  const esperados = [0, 3, 5, 7, 9, 12, 15, 17, 19, 21, 22]
  const obtenerTrastes = html => [...html.matchAll(/class="traste">(\d+)<\/text>/g)].map(m => Number(m[1]))
  const obtenerPuntos = html => [...html.matchAll(/class="punto-traste" cx="([\d.]+)" cy="([\d.]+)"/g)]
    .map(([, x, y]) => [(Number(x) - 27) / 29, Number(y)])
  const puntos = [[3, 79], [5, 79], [7, 79], [9, 79], [12, 59], [12, 99], [15, 79], [17, 79], [19, 79], [21, 79]]
  for (const orientacion of ['vertical', 'apaisado']) {
    const tema = imprimirTema(contenidoTemaPDF({ nombre: 'Tema' }, [escala]), ['escala'], orientacion)
    const pizarra = imprimirPizarra({ elementos: [{ tipo: 'arpegio', datos: arpegio }] }, null, orientacion,
      new Map([[arpegio.id, { referenciaActiva: true, patrones: [4] }]]))
    assert.deepEqual(obtenerTrastes(tema), esperados)
    assert.deepEqual(obtenerTrastes(pizarra), esperados)
    assert.deepEqual(obtenerPuntos(tema), puntos)
    assert.deepEqual(obtenerPuntos(pizarra), puntos)
    assert.match(pizarra, /class="nota-referencia" cx="578" cy="129"/) // B en 19 de la sexta cuerda
    assert.doesNotMatch(pizarra.slice(pizarra.indexOf('<main')), /<button/)
  }
})

