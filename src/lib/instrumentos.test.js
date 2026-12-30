import test from 'node:test'
import assert from 'node:assert/strict'
import { contextoInicial, instrumentoDe } from './instrumentos/registro.js'
import { representacionDe, representacionInicial, vistaAcorde } from './instrumentos/representacion.js'
import { guardarNotas, leerNotas } from './notasConAcordes.js'
import { leerPizarra, ponerElemento, pizarraVacia } from './pizarra.js'
import { elegirNotacion } from './notacion.js'
import { elegirIdioma } from '../i18n/index.js'
import { imprimirPizarra, contenidoTemaPDF, imprimirTema } from './impresionPDF.js'

test('el contexto inicial se copia y una selección explícita incompatible no se sustituye por guitarra', () => {
  const perfil = { principal: 'guitarra', afinaciones: { guitarra: 'estandar' } }
  const contexto = contextoInicial(perfil)
  perfil.afinaciones.guitarra = 'otra'
  assert.deepEqual(contexto, { instrumento: 'guitarra', afinacion: 'estandar' })
  assert.equal(representacionInicial(perfil, {}, contexto), representacionDe({}))
  assert.equal(representacionInicial(perfil, { afinacion: 'otra' }, contexto), null)
  assert.equal(representacionDe({ contexto: { instrumento: 'desconocido', afinacion: 'estandar' } }), null)
  assert.equal(representacionDe({ contexto }), representacionDe({}))
  assert.equal(instrumentoDe({}).ficha.capacidades.representacion, 'diapason')
})

test('la misma altura real identifica una cuerda visual y su fila de digitación histórica', () => {
  const { diapason, digitaciones } = representacionDe({})
  assert.deepEqual(diapason.registro, { minimo: 40, maximo: 86 })
  assert.deepEqual(diapason.alturas, [64, 59, 55, 50, 45, 40])
  for (const { cuerda, fila } of diapason.cuerdas) {
    for (let traste = 0; traste <= diapason.completos; traste++) {
      assert.equal(digitaciones.alturaDigitacion({ fila, traste }), diapason.alturas[cuerda] + traste)
    }
  }
})

test('el editor mantiene los índices originales, las cuerdas abiertas y el borrador anterior', () => {
  const { crearAcorde, editarCelda, numerarTrasteAcorde } = representacionDe({}).editor
  const original = numerarTrasteAcorde({ ...crearAcorde(), ventanaManual: true }, 0, '7')
  const pisada = editarCelda(original, 0, 2, false)
  assert.equal(editarCelda(pisada, 0, 1, true), pisada)
  const tonica = editarCelda(pisada, 0, 2, true)
  assert.equal(vistaAcorde(tonica, true).filas[0].celdas[2].nota, 'C#')
  const abierta = editarCelda(tonica, 0, 2, false)
  assert.equal(abierta.tonica, null)
  const marcada = editarCelda(abierta, 0, 2, true, true)
  assert.equal(vistaAcorde(marcada).filas[0].abierta.esTonica, true)
  const muda = editarCelda(marcada, 0, 2, false, true)
  assert.equal(muda.posiciones[0][2], 'muteada')
  assert.equal(original.posiciones[0][2], 'vacio')
  assert.equal(tonica.posiciones[0][2], 'presionada')
})

test('abrir, cambiar idioma y cifrado e imprimir no escribe ni cambia los documentos v1', () => {
  const { editor } = representacionDe({})
  const acorde = editor.editarCelda({ ...editor.crearAcorde(), nombre: 'E', trastes: ['1','2','3','4'] }, 2, 0, false)
  const notas = guardarNotas({ texto: 'La letra', acordes: [acorde] })
  const datos = JSON.stringify(ponerElemento(pizarraVacia(), 'acorde', acorde))
  const pizarra = leerPizarra({ getItem: () => datos, setItem: () => assert.fail('Escritura al leer') })
  const documento = leerNotas(notas)
  const contenido = contenidoTemaPDF({ nombre: 'Prueba', notas })
  const antes = structuredClone(contenido)
  try {
    for (const idioma of ['es', 'en']) for (const sistema of ['americana', 'latina']) {
      elegirIdioma(idioma)
      elegirNotacion(sistema)
      vistaAcorde(documento.acordes[0])
      imprimirPizarra(pizarra, null)
      imprimirTema(contenido, ['acordes'])
      assert.deepEqual(contenido, antes)
      assert.equal(guardarNotas(documento), notas)
      assert.equal(JSON.stringify(pizarra), datos)
    }
  } finally {
    elegirIdioma('es')
    elegirNotacion('americana')
  }
})
