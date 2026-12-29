import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizarArpegio, obtenerMarcadoresArpegio } from './arpegios.js'
import { ventanasCagedArpegio } from './cagedArpegios.js'
import { datosConGrafia } from './enarmoniaDiapason.js'
import { AFINACION, NOTAS, notaEnTraste } from './escalas.js'
import { imprimirPizarra } from './impresionPDF.js'
import { guardarPizarra, leerPizarra, pizarraVacia, ponerElemento, reiniciarTransposicionPizarra, transponerPizarra } from './pizarra.js'
import { crearCapaReferencia } from './referenciaArpegio.js'

const a7 = { id: 'a7', tonica: 'A', calidad: '7', escalaReferencia: { tonica: 'D', tipo: 'mayor' } }
const marcadoresA7 = obtenerMarcadoresArpegio(a7)

test('la referencia muestra sólo las notas complementarias, incluso con terceras distintas y enarmonías', () => {
  const casos = [
    ['A', '7', 'D', 'mayor', ['D', 'F#', 'B']],
    ['A', '7', 'A', 'mixolidio', ['B', 'D', 'F#']],
    ['A', '7', 'A', 'pentatonica_menor', ['C', 'D']],
    ['A', '7', 'A', 'blues', ['C', 'D', 'Eb']],
    ['B', 'm7', 'B', 'menor', ['C#', 'E', 'G']],
    ['F#', 'm7', 'B', 'menor', ['B', 'D', 'G']],
    ['E', 'm7', 'B', 'menor', ['C#', 'F#', 'A']],
    ['G', 'maj7', 'B', 'menor', ['C#', 'E', 'A']],
    ['A', 'dim7', 'D', 'mayor', ['D', 'E', 'G', 'B', 'C#']],
  ]
  for (const [tonica, calidad, raiz, tipo, complementarias] of casos) {
    const arpegio = { tonica, calidad, escalaReferencia: { tonica: raiz, tipo } }
    const notas = obtenerMarcadoresArpegio(arpegio)
    const copia = structuredClone(notas)
    const capa = crearCapaReferencia(arpegio, notas)
    assert.deepEqual(new Set(NOTAS.map(altura => capa(0, altura)?.nota).filter(Boolean)), new Set(complementarias))
    for (const altura of notas.keys()) assert.equal(capa(5, altura), undefined)
    assert.deepEqual(notas, copia)
  }
  assert.equal(crearCapaReferencia({ tonica: 'A', calidad: '7' }, marcadoresA7), undefined)
})

test('A7 delimita la referencia por sus propias ventanas, con uniones y octavas separadas', () => {
  assert.deepEqual(ventanasCagedArpegio(a7, [4]), [{ desde: 4, hasta: 8 }])
  assert.deepEqual(ventanasCagedArpegio(a7, [2]), [{ desde: 0, hasta: 3 }, { desde: 11, hasta: 15 }])
  assert.deepEqual(ventanasCagedArpegio({ tonica: 'E', calidad: '7' }, [4]), [{ desde: 0, hasta: 3 }, { desde: 11, hasta: 15 }])
  const seleccion = crearCapaReferencia(a7, marcadoresA7, [2, 4])
  const completa = crearCapaReferencia(a7, marcadoresA7)
  const cinco = crearCapaReferencia(a7, marcadoresA7, [1, 2, 3, 4, 5])
  for (const cuerda of AFINACION) for (let traste = 0; traste <= 15; traste++) {
    const altura = notaEnTraste(cuerda, traste)
    assert.deepEqual(seleccion(traste, altura), traste <= 8 || traste >= 11 ? completa(traste, altura) : undefined)
    assert.deepEqual(cinco(traste, altura), completa(traste, altura))
  }
  assert.deepEqual(seleccion(0, 'D'), { nota: 'D', esReferencia: true })
  assert.deepEqual(seleccion(14, 'F#'), { nota: 'F#', esReferencia: true })
  assert.equal(seleccion(10, 'D'), undefined)
})

test('las formas A y G de maj7 unen sus nuevas ventanas y la enarmonía conserva sus posiciones', () => {
  const arpegio = { tonica: 'G#', calidad: 'maj7', escalaReferencia: { tonica: 'G#', tipo: 'mayor' } }
  const notas = obtenerMarcadoresArpegio(arpegio)
  const formaA = crearCapaReferencia(arpegio, notas, [2], 22)
  const formaG = crearCapaReferencia(arpegio, notas, [3], 22)
  const juntas = crearCapaReferencia(arpegio, notas, [2, 3], 22)
  const visible = datosConGrafia(arpegio, 'b')
  const enarmonica = crearCapaReferencia(visible, obtenerMarcadoresArpegio(visible), [2, 3], 22)

  const marca = { nota: 'A#', esReferencia: true }
  assert.deepEqual(formaA(22, 'A#'), marca)
  assert.equal(formaA(2, 'A#'), undefined)
  assert.equal(formaA(14, 'A#'), undefined)
  assert.deepEqual(formaG(17, 'A#'), marca)
  assert.equal(formaG(12, 'A#'), undefined)
  assert.equal(formaG(18, 'A#'), undefined)

  for (let traste = 0; traste <= 22; traste++) for (const clase of NOTAS) {
    const conjunta = juntas(traste, clase)
    assert.deepEqual(conjunta, formaA(traste, clase) ?? formaG(traste, clase))
    assert.equal(Boolean(enarmonica(traste, clase)), Boolean(conjunta))
  }
  assert.deepEqual(juntas(14, 'A#'), marca)
  assert.deepEqual(enarmonica(14, 'A#'), { nota: 'Bb', esReferencia: true })
})

test('la referencia se recupera, cambia y elimina, y se transporta junto al arpegio', () => {
  const historico = normalizarArpegio({ id: 'historico', tonica: 'B', calidad: 'm7' })
  assert.deepEqual(historico, { id: 'historico', tonica: 'B', calidad: 'm7' })
  assert.deepEqual(normalizarArpegio({ ...historico, escalaReferencia: { tonica: 'X', tipo: 'mayor' } }), historico)
  assert.deepEqual(normalizarArpegio({ ...historico, escalaReferencia: { tonica: 'D', tipo: 'inexistente' } }), historico)
  const base = ponerElemento(ponerElemento(pizarraVacia(), 'arpegio', a7), 'arpegio', historico)
  const subida = transponerPizarra(base, 2)
  assert.deepEqual(subida.elementos[0].datos, { ...a7, tonica: 'B', escalaReferencia: { tonica: 'E', tipo: 'mayor' } })
  assert.deepEqual(subida.elementos[1].datos, { ...historico, tonica: 'Db' })
  assert.deepEqual(reiniciarTransposicionPizarra(subida), base)

  let texto
  const storage = { setItem: (_, valor) => { texto = valor }, getItem: () => texto }
  const editada = ponerElemento(base, 'arpegio', { id: a7.id, escalaReferencia: { tonica: 'A', tipo: 'pentatonica_menor' }, referenciaActiva: true })
  guardarPizarra(storage, editada)
  const abierta = leerPizarra(storage)
  assert.deepEqual(abierta.elementos[0].datos, { ...a7, escalaReferencia: { tonica: 'A', tipo: 'pentatonica_menor' } })
  assert.deepEqual(abierta.elementos[1].datos, historico)
  const quitada = ponerElemento(abierta, 'arpegio', { id: a7.id, escalaReferencia: null })
  assert.deepEqual(quitada.elementos[0].datos, { id: a7.id, tonica: 'A', calidad: '7' })
})

test('el PDF conserva el filtro CAGED aunque la escala de referencia esté apagada', () => {
  const pizarra = ponerElemento(pizarraVacia(), 'arpegio', a7)
  const contar = html => [...html.matchAll(/class="nota-referencia"/g)].length
  const desdeBiblioteca = imprimirPizarra(pizarra)
  assert.equal(contar(desdeBiblioteca), 0)
  assert.doesNotMatch(desdeBiblioteca, /Escala de referencia:/)
  const vista = new Map([[a7.id, { referenciaActiva: false, patrones: [2] }]])
  const sinReferencia = imprimirPizarra(pizarra, null, 'apaisado', vista)
  assert.equal(contar(sinReferencia), 0)
  assert.match(sinReferencia, /class="nota[^"]* tenue"/)
  const completa = imprimirPizarra(pizarra, null, 'apaisado', new Map([[a7.id, { referenciaActiva: true }]]))
  const parcial = imprimirPizarra(pizarra, null, 'apaisado', new Map([[a7.id, { referenciaActiva: true, patrones: [2] }]]))
  assert.match(parcial, /Escala de referencia: D mayor/)
  assert.match(parcial, /class="nota-referencia" cx="27" cy="89"/) // D al aire en la 4ª
  assert.match(parcial, /class="nota-referencia" cx="433" cy="29"/) // F# en traste 14
  assert.equal([...sinReferencia.matchAll(/class="nota[^"]* tenue"/g)].length,
    [...parcial.matchAll(/class="nota[^"]* tenue"/g)].length)
  assert.ok(contar(parcial) > 0 && contar(parcial) < contar(completa))
  assert.doesNotMatch(parcial.slice(parcial.indexOf('<main')), /<button/)
})
