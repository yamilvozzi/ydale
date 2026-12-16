import test from 'node:test'
import assert from 'node:assert/strict'
import { RAICES_ACORDES } from './catalogoAcordes.js'
import { calcularTonalidad, claseDeNota, sectoresCirculo, seleccionCirculo } from './circuloQuintas.js'
import { AFINACION, NOTAS, TIPOS_ESCALA, notaEnTraste, obtenerMarcadoresEscala } from './escalas.js'
import { analizarSeleccion, armonizar, patronesEscala } from './exploracionPizarra.js'
import { interpretarAcorde, MIDI_AL_AIRE } from './generadorAcordes.js'
import { describirPosicion, editarPosicion, propuestasPizarra } from './opcionesGenerador.js'
import { acordesVisibles, obtenerMarcadoresEscalaConAcorde } from './resaltadoEscala.js'
import { normalizarPizarra, pizarraVacia, ponerElemento, transponerPizarra } from './pizarra.js'

test('al encadenar quintas, una doble alteración abre una escala equivalente válida', () => {
  for (const tonica of RAICES_ACORDES) for (const modo of ['mayor', 'menor']) {
    for (const sector of sectoresCirculo(calcularTonalidad(tonica, modo))) {
      const destino = seleccionCirculo(sector)
      assert.ok(RAICES_ACORDES.includes(destino.tonica))
      assert.equal(destino.modo, sector.modo)
      assert.equal(claseDeNota(destino.tonica), claseDeNota(sector.tonica))
      if (sector.tonica.length <= 2) assert.equal(destino.tonica, sector.tonica)
    }
  }
})

test('las tríadas de mayor y menor natural coinciden con el círculo, incluso sus enarmonías', () => {
  for (const tonica of RAICES_ACORDES) for (const tipo of ['mayor', 'menor']) {
    const acordes = armonizar(obtenerMarcadoresEscala(tonica, tipo))
    const circulo = calcularTonalidad(tonica, tipo).acordes
    assert.deepEqual(acordes.map(a => a.grado), circulo.map(a => a.grado))
    assert.deepEqual(acordes.map(a => a.notas[0]), circulo.map(a => a.tonica))
  }
})

test('la armonización usa terceras diatónicas y genera acordes interpretables en todos los modos y raíces', () => {
  for (const tonica of RAICES_ACORDES) for (const { valor } of TIPOS_ESCALA) {
    const escala = obtenerMarcadoresEscala(tonica, valor)
    const nombres = [...escala.values()].map(m => m.nota)
    for (const septimas of [false, true]) {
      const acordes = armonizar(escala, septimas)
      assert.equal(acordes.length, escala.size === 7 ? 7 : 0)
      acordes.forEach((a, i) => {
        assert.equal(a.notas.length, septimas ? 4 : 3)
        assert.deepEqual(a.notas, a.notas.map((_, j) => nombres[(i + j * 2) % 7]))
        assert.deepEqual(interpretarAcorde(a.cifrado).notas.map(n => n.clase), a.notas.map(claseDeNota))
      })
    }
  }
  assert.deepEqual(armonizar(obtenerMarcadoresEscala('D', 'dorico'), true).map(a => a.nombre),
    ['Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5', 'Cmaj7'])
})

test('los patrones completos recorren todas las cuerdas sin duplicar, saltar ni inventar alturas', () => {
  for (const tonica of NOTAS) for (const { valor } of TIPOS_ESCALA) {
    const escala = obtenerMarcadoresEscala(tonica, valor)
    const patrones = patronesEscala(escala)
    assert.equal(patrones.length, valor === 'blues' ? 0 : escala.size)
    patrones.forEach(({ inicio, fin, posiciones }, i) => {
      assert.ok(inicio >= 0 && fin - inicio <= 6)
      assert.equal(posiciones.length, escala.size === 5 ? 12 : 18)
      posiciones.forEach(({ cuerda, traste, midi }, j) => {
        assert.equal(cuerda, 5 - Math.floor(j / (posiciones.length / 6)))
        assert.equal(midi, MIDI_AL_AIRE[cuerda] + traste)
        assert.equal(notaEnTraste(AFINACION[cuerda], traste), [...escala.keys()][(i + j) % escala.size])
        if (j) assert.ok(midi > posiciones[j - 1].midi && midi - posiciones[j - 1].midi <= 3)
      })
    })
  }
})

test('primera caja de Am y patrón de tres notas de C, de sexta a primera', () => {
  const trastes = (tonica, tipo) => patronesEscala(obtenerMarcadoresEscala(tonica, tipo))[0].posiciones.map(p => p.traste)
  assert.deepEqual(trastes('A', 'pentatonica_menor'), [5, 8, 5, 7, 5, 7, 5, 7, 5, 8, 5, 8])
  assert.deepEqual(trastes('C', 'mayor'), [8, 10, 12, 8, 10, 12, 9, 10, 12, 9, 10, 12, 10, 12, 13, 10, 12, 13])
})

test('el audio sigue la intersección de la escala con el acorde y la posición', () => {
  const escala = obtenerMarcadoresEscala('E', 'menor')
  const seleccion = analizarSeleccion(escala, null, 'B7')
  assert.deepEqual(seleccion.fuera, ['D#'])
  assert.deepEqual(seleccion.melodía, [59, 66, 69, 71])
  const grado = armonizar(escala, true)[0]
  const patron = patronesEscala(escala)[0]
  const audio = analizarSeleccion(escala, grado, 'B7', patron)
  const grafico = obtenerMarcadoresEscalaConAcorde('E', 'menor', 'Em7')
  assert.deepEqual(audio.melodía, patron.posiciones.filter(p => !grafico.get(NOTAS[p.midi % 12]).esAtenuada).map(p => p.midi))
  assert.deepEqual(analizarSeleccion(escala).melodía, [52, 54, 55, 57, 59, 60, 62, 64])
  assert.deepEqual(analizarSeleccion(escala, null, 'C/E').melodía, [52, 55, 60, 64])
})

test('una tónica opcional no puede deshacer la inversión elegida', () => {
  for (const nombre of ['C7', 'Dm7', 'Cmaj7', 'A9']) {
    for (const nota of interpretarAcorde(nombre).notas) {
      for (const p of propuestasPizarra(nombre, { claseBajo: nota.clase })) {
        assert.ok(!p.opcional || p.opcional.midi > p.principal.at(-1).midi)
      }
    }
  }
})

test('el filtro de bajo encuentra todas las inversiones de las tríadas antes del límite de propuestas', () => {
  for (const raiz of NOTAS) for (const calidad of ['', 'm', 'dim']) {
    const acorde = interpretarAcorde(raiz + calidad)
    for (const [i, nota] of acorde.notas.entries()) {
      const propuestas = propuestasPizarra(acorde, { claseBajo: nota.clase })
      assert.ok(propuestas.length)
      for (const p of propuestas) {
        const { voces, inversion, ventana } = describirPosicion(acorde, p)
        assert.equal(inversion, ['Fundamental', '1ª inversión', '2ª inversión'][i])
        assert.equal(voces[0].clase, nota.clase)
        assert.ok(voces.every((v, j) => v.traste >= ventana.inicio && v.traste <= ventana.fin && (!j || v.midi > voces[j - 1].midi)))
        assert.ok(p.dedos <= 4)
      }
    }
  }
})

test('el bajo elegido sobrevive a la edición, el guardado y la transposición junto a los chips', () => {
  const acorde = interpretarAcorde('Dm7')
  const propuesta = propuestasPizarra(acorde, { claseBajo: 5 })[0]
  assert.equal(editarPosicion(acorde, propuesta, null).nombre, 'Dm7')
  const editable = editarPosicion(acorde, propuesta, 5)
  assert.equal(editable.nombre, 'Dm7/F')
  assert.equal(editable.bajo.cuerda, propuesta.principal.at(-1).cuerda)
  const escala = { tonica: 'A', tipo: 'menor', resaltado: { seleccionado: 'a', acordes: [{ id: 'a', nombre: 'Dm7/F', tonica: 'A' }] } }
  const datos = ponerElemento(ponerElemento(pizarraVacia(), 'acorde', editable), 'escala', escala)
  const [posicion, ficha] = normalizarPizarra(transponerPizarra(datos, 2)).elementos
  assert.equal(posicion.datos.nombre, 'Em7/G')
  assert.ok(posicion.datos.bajo)
  assert.equal(acordesVisibles(ficha.datos.tonica, ficha.datos.resaltado.acordes)[0].nombre, 'Em7/G')
})

test('sólo se etiquetan formas mayores CAGED completas y el bajo ajeno no se duplica', () => {
  for (const raiz of 'CAGED') {
    assert.equal(propuestasPizarra(raiz, { completo: true })[0].formaCaged, raiz)
    assert.ok(propuestasPizarra(raiz).every(p => !p.formaCaged))
    assert.ok(propuestasPizarra(raiz + 'm', { completo: true }).every(p => !p.formaCaged))
  }
  const slash = propuestasPizarra('C/D', { completo: true })
  assert.ok(slash.length)
  for (const p of slash) {
    assert.equal(p.principal.at(-1).nota, 'D')
    assert.equal(p.principal.filter(n => n.nota === 'D').length, 1)
  }
  const filtradas = propuestasPizarra('G7', { completo: true, claseBajo: 5 })
  assert.ok(filtradas.length && filtradas.every(p => p.principal.at(-1).nota === 'F'))
})
