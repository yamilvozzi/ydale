import test from 'node:test'
import assert from 'node:assert/strict'
import { desplazamientoPizarra, guardarPizarra, leerPizarra, pizarraVacia, ponerElemento, reiniciarTransposicionPizarra, transponerPizarra } from './pizarra.js'
import { generarPosiciones, interpretarAcorde, propuestaAEditable } from './generadorAcordes.js'
import { reordenarGrupo } from './ordenTarjetas.js'
import { AFINACION } from './escalas.js'
import { claseDeNota } from './circuloQuintas.js'
import { copiarMusicaAPizarra } from './musicaRepertorio.js'
import { conservarGrafiasVigentes, revisarGrafiasTranspuestas } from './grafiasTransposicion.js'

function diagrama(nombre) {
  const acorde = interpretarAcorde(nombre)
  return propuestaAEditable(acorde, generarPosiciones(acorde, { completo: true })[0])
}
const voces = acorde => acorde.posiciones.flatMap((fila, cuerda) => fila.flatMap((estado, columna) => ['aire', 'presionada'].includes(estado)
  ? [{ cuerda, clase: (claseDeNota(AFINACION[cuerda]) + (estado === 'aire' ? 0 : Number(acorde.trastes[columna]))) % 12 }] : []))
function pizarra() {
  return ponerElemento(ponerElemento(pizarraVacia(), 'escala', { id: 'escala', tonica: 'E', tipo: 'menor' }), 'acorde', diagrama('Em'))
}
function almacenamiento() {
  let texto
  return { setItem: (_, valor) => { texto = valor }, getItem: () => texto ?? null }
}

test('comienza en cero y acumula subidas y bajadas, sin reducir el contador módulo doce', () => {
  let datos = pizarra()
  assert.equal(desplazamientoPizarra(datos), 0)
  for (let i = 1; i <= 3; i++) { datos = transponerPizarra(datos, 1); assert.equal(desplazamientoPizarra(datos), i) }
  assert.equal(datos.elementos[0].datos.tonica, 'G')
  const reiniciada = reiniciarTransposicionPizarra(datos)
  assert.equal(desplazamientoPizarra(reiniciada), 0)
  assert.equal(reiniciada.elementos[0].datos.tonica, 'E')
  datos = transponerPizarra(transponerPizarra(reiniciada, -1), -1)
  assert.equal(desplazamientoPizarra(datos), -2)
  assert.equal(datos.elementos[0].datos.tonica, 'D')
  assert.equal(reiniciarTransposicionPizarra(datos).elementos[0].datos.tonica, 'E')
  assert.equal(desplazamientoPizarra(transponerPizarra(datos, 15)), 13)
})

test('el contador se conserva al guardar y reabrir, y las pizarras anteriores comienzan en cero', () => {
  const storage = almacenamiento()
  const original = pizarra()
  guardarPizarra(storage, original)
  assert.deepEqual(leerPizarra(storage), original)
  const desplazada = transponerPizarra(original, 3)
  guardarPizarra(storage, desplazada)
  assert.deepEqual(leerPizarra(storage), desplazada)
  assert.equal(desplazamientoPizarra(leerPizarra(storage)), 3)
  for (const valor of [1.5, '3', null]) assert.throws(() => leerPizarra({ getItem: () => JSON.stringify({ ...original, desplazamiento: valor }) }), /Desplazamiento/)
})

test('reset aplica la inversa sobre las ediciones, elementos nuevos, borrados y orden actuales, sin recuperar una copia', () => {
  const origen = pizarra()
  let datos = transponerPizarra(origen, 3)
  datos = ponerElemento(datos, 'escala', { ...datos.elementos[0].datos, tonica: 'A', tipo: 'dorico' })
  datos = ponerElemento(datos, 'acorde', { ...datos.elementos[1].datos, nombre: 'Gm7' })
  const nuevo = diagrama('D7/F#')
  datos = ponerElemento(datos, 'acorde', nuevo)
  assert.equal(desplazamientoPizarra(datos), 3)
  datos = { ...datos, elementos: reordenarGrupo(datos.elementos, 'acorde', datos.elementos.filter(e => e.tipo === 'acorde').map(e => e.datos).reverse()) }
  datos = { ...datos, elementos: datos.elementos.filter(e => e.datos.id !== origen.elementos[1].datos.id) }
  const actual = structuredClone(datos)
  const reset = reiniciarTransposicionPizarra(datos)
  assert.deepEqual(datos, actual)
  assert.equal(desplazamientoPizarra(reset), 0)
  assert.deepEqual(reset.elementos.map(e => e.datos.id), datos.elementos.map(e => e.datos.id))
  assert.equal(reset.elementos[0].datos.tonica, 'F#') // A editado - 3, no E de la pizarra original.
  assert.equal(reset.elementos[0].datos.tipo, 'dorico')
  const acorde = reset.elementos.find(e => e.datos.id === nuevo.id).datos
  assert.equal(acorde.nombre, 'B7/D#') // Conserva la grafía con sostenidos del bajo F#.
  assert.deepEqual(voces(acorde), voces(nuevo).map(v => ({ ...v, clase: (v.clase + 9) % 12 })))
  assert.equal(reset.elementos.length, 2)
})

test('reset de cero no recalcula los diagramas; vaciar y cargar otro tema fijan un origen nuevo', () => {
  const datos = pizarra()
  assert.equal(reiniciarTransposicionPizarra(datos), datos)
  assert.equal(desplazamientoPizarra(pizarraVacia()), 0)
  const copia = copiarMusicaAPizarra({ nombre: 'Tema', escalas: [{ tonica: 'D', tipo: 'mayor' }], acordes: [] })
  assert.equal(desplazamientoPizarra(copia), 0)
  assert.deepEqual(reiniciarTransposicionPizarra({ ...pizarraVacia(), desplazamiento: 3 }), pizarraVacia())
  assert.equal(transponerPizarra(pizarraVacia(), 1).elementos.length, 0)
})

test('si una edición impide transportar, reset falla sin cambiar elementos ni contador', () => {
  let datos = transponerPizarra(pizarra(), 3)
  const acorde = datos.elementos[1].datos
  datos = ponerElemento(datos, 'acorde', { ...acorde, trastes: acorde.trastes.map(() => '') })
  const actual = structuredClone(datos)
  assert.throws(() => reiniciarTransposicionPizarra(datos), /Definí los números/)
  assert.deepEqual(datos, actual)
  for (const delta of [NaN, Infinity, '1', 0.5]) assert.throws(() => transponerPizarra(datos, delta), /entero/)
})

test('el registro de sesión recupera las grafías de escalas, arpegios y referencias al volver a cero', () => {
  for (const tonica of ['C#', 'D#', 'G#', 'A#', 'Db', 'Gb', 'Cb', 'E#']) {
    const escala = { id: 'esc', tonica, tipo: 'frigio' }
    const arpegio = { id: 'arp', tonica, calidad: 'm7', escalaReferencia: { tonica, tipo: 'menor' } }
    const original = ponerElemento(ponerElemento(pizarraVacia(), 'escala', escala), 'arpegio', arpegio)
    const subida = revisarGrafiasTranspuestas(original, transponerPizarra(original, 1), new Map())
    const continua = revisarGrafiasTranspuestas(subida.datos, transponerPizarra(subida.datos, 4), subida.grafias)
    for (const aplicar of [reiniciarTransposicionPizarra, datos => transponerPizarra(datos, -5)]) {
      const resultado = revisarGrafiasTranspuestas(continua.datos, aplicar(continua.datos), continua.grafias)
      assert.deepEqual(resultado.datos, original)
      assert.equal(resultado.grafias.size, 0)
    }
    const storage = almacenamiento()
    guardarPizarra(storage, subida.datos)
    assert.deepEqual(leerPizarra(storage), transponerPizarra(original, 1))
  }
})

test('el restablecimiento aplica la inversa a las tónicas editadas y preserva otros cambios', () => {
  const original = ponerElemento(pizarraVacia(), 'arpegio', {
    id: 'arp', tonica: 'G#', calidad: 'm7', escalaReferencia: { tonica: 'D#', tipo: 'mayor' },
  })
  const subida = revisarGrafiasTranspuestas(original, transponerPizarra(original, 1), new Map())
  const editada = ponerElemento(subida.datos, 'arpegio', {
    id: 'arp', calidad: 'dim7', escalaReferencia: { tonica: 'D', tipo: 'frigio' },
  })
  const conNuevaEscala = ponerElemento(editada, 'escala', { id: 'nueva', tonica: 'B', tipo: 'menor' })
  const vigentes = conservarGrafiasVigentes(conNuevaEscala, subida.grafias)
  const { datos } = revisarGrafiasTranspuestas(conNuevaEscala, reiniciarTransposicionPizarra(conNuevaEscala), vigentes)
  assert.deepEqual(datos.elementos.map(e => [e.datos.id, e.datos.tonica]), [['arp', 'G#'], ['nueva', 'Bb']])
  assert.equal(datos.elementos[0].datos.calidad, 'dim7')
  assert.deepEqual(datos.elementos[0].datos.escalaReferencia, { tonica: 'Db', tipo: 'frigio' })
})
