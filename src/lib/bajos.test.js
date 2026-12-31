import { resumenAcordeBajo } from './vistaAcordeBajo.js'
import { leerPerfil } from './perfil.js'
import { cambiosPizarra, guardarTrabajoPizarra, leerTrabajoPizarra } from './proyectosPizarra.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { representacionDe, representacionInicial, vistaAcorde } from './instrumentos/representacion.js'
import { interpretarAcorde } from './analisisAcordes.js'
import { NOTAS, TIPOS_ESCALA, obtenerMarcadoresEscala } from './escalas.js'
import { SEPTIMAS_ARPEGIO, TRIADAS_ARPEGIO, obtenerMarcadoresArpegio } from './arpegios.js'
import { guardarNotas, leerNotas, notasActivas } from './notasConAcordes.js'
import { documentoPizarra, normalizarPizarra, transponerPizarra } from './pizarra.js'
import { prepararMusicaTema, copiarMusicaAPizarra } from './musicaRepertorio.js'
import { contenidoTemaPDF, imprimirTema, imprimirPizarra } from './impresionPDF.js'
import { elegirIdioma, idiomas, tr } from '../i18n/index.js'
import { elegirNotacion } from './notacion.js'
import { preferenciasValidas } from './preferenciasDigitacion.js'

const guitarra = representacionDe({})
const calidades = [...TRIADAS_ARPEGIO, ...SEPTIMAS_ARPEGIO]

for (const [instrumento, alturas] of [['bajo4', [43, 38, 33, 28]], ['bajo5', [43, 38, 33, 28, 23]]]) {
  const contexto = { instrumento, afinacion: 'estandar' }
  const bajo = representacionDe({ contexto })
  const cantidad = alturas.length

  test(instrumento + ' cubre todas las posiciones de cada escala y arpegio', () => {
    const { diapason } = bajo
    assert.deepEqual(diapason.registro, { minimo: alturas.at(-1), maximo: 63 })
    assert.deepEqual(diapason.alturas, alturas)
    function verificar(patrones, notas) {
      assert.equal(patrones.size, 3)
      const union = new Set([...patrones.values()].flatMap(p => [...p]))
      for (const posiciones of patrones.values()) {
        const clases = new Set()
        for (const clave of posiciones) {
          const [cuerda, traste] = clave.split(':').map(Number)
          assert.ok(traste >= 0 && traste <= 20)
          clases.add(diapason.nota(cuerda, traste))
        }
        assert.deepEqual(clases, new Set(notas.keys()))
      }
      for (const [cuerda, abierta] of alturas.entries()) {
        for (let t = 0; t <= 20; t++) {
          const nota = NOTAS[(abierta + t) % 12]
          assert.equal(diapason.nota(cuerda, t), nota)
          assert.equal(union.has(cuerda + ':' + t), notas.has(nota))
        }
      }
    }
    for (const tonica of [...NOTAS, 'Db', 'Eb', 'Gb', 'Ab', 'Bb']) {
      for (const { valor } of TIPOS_ESCALA) verificar(bajo.patronesEscala(tonica, valor), obtenerMarcadoresEscala(tonica, valor))
      for (const { calidad } of calidades) {
        const a = { tonica, calidad }
        verificar(bajo.patronesArpegio(a), obtenerMarcadoresArpegio(a))
      }
    }
  })

  test(instrumento + ' · las alternativas de bajo preservan altura y se guardan sin tocar CAGED', () => {
    const d = bajo.digitaciones
    const original = d.digitacionOriginal('7', 1)
    const { visibles, traslado } = d.aparicionEditable(original, 0)
    const origen = visibles.find(p => d.alternativasDigitacion(original, traslado, p).length)
    const [destino] = d.alternativasDigitacion(original, traslado, origen)
    assert.equal(d.alturaDigitacion(origen), d.alturaDigitacion(destino))
    const digitacion = d.sustituirPosicion(original, traslado, origen, destino)
    assert.ok(d.validarDigitacion('7', 1, digitacion))
    assert.ok(!guitarra.digitaciones.validarDigitacion('7', 1, digitacion))
    const fila = { usuario_id: 'u', calidad: '7', patron: 1, revision: crypto.randomUUID() }
    const preferencias = preferenciasValidas([{ ...fila, contexto, digitacion },
      { ...fila, digitacion: guitarra.digitaciones.digitacionOriginal('7', 1) }], 'u')
    assert.equal(preferencias.size, 2)
    const a = { tonica: 'C', calidad: '7' }
    assert.notDeepEqual(bajo.patronesArpegio(a, 20, preferencias), bajo.patronesArpegio(a))
    assert.deepEqual(guitarra.patronesArpegio(a, 22, preferencias), guitarra.patronesArpegio(a, 22))
  })

  test(instrumento + ' · tríadas compactas, inversión, edición manual y transporte físico por cuerda', () => {
    for (const nombre of ['C', 'Dm', 'F#dim', 'Bbaug', 'C/E', 'C/G']) {
      const acorde = interpretarAcorde(nombre)
      const propuestas = bajo.propuestasDelModal(acorde, { voces: '3' })
      assert.ok(propuestas.length, nombre)
      for (const p of propuestas) {
        const trastes = p.principal.map(n => n.traste)
        assert.ok(Math.max(...trastes) - Math.min(...trastes) <= 3)
        assert.deepEqual(new Set(p.principal.map(n => n.clase)), new Set(acorde.notas.map(n => n.clase)))
        if (acorde.bajo) assert.equal(p.principal.at(-1).clase, acorde.bajo.clase)
        const dibujo = bajo.propuestaAEditable(acorde, p)
        assert.equal(vistaAcorde(dibujo).filas.length, cantidad)
        assert.ok(vistaAcorde(dibujo).trastes.every(n => Number(n) <= 20))
      }
    }
    for (const nombre of ['C7', 'Dm7', 'Emaj7', 'C7sus4', 'Cdim7', 'C7/Bb']) {
      const acorde = interpretarAcorde(nombre)
      const propuestas = bajo.propuestasDelModal(acorde, { voces: '4' })
      assert.ok(propuestas.length, nombre)
      for (const p of propuestas) {
        assert.equal(p.omitidas.length, 0)
        assert.equal(new Set(p.principal.map(n => n.cuerda)).size, 4)
        if (acorde.bajo) assert.equal(p.principal.at(-1).clase, acorde.bajo.clase)
      }
    }
    for (const nombre of ['Csus2', 'Csus4', 'C7', 'C7sus4']) {
      const acorde = interpretarAcorde(nombre)
      const [p] = bajo.propuestasDelModal(acorde, { voces: '2', grupo: '1-3' })
      assert.equal(p.principal.length, 2)
      assert.ok(p.principal.every(n => n.cuerda <= 2))
      assert.ok(!p.omitidas.some(n => n.esencial && n.intervalo !== 7))
      const guardado = leerNotas(guardarNotas({ acordes: [bajo.propuestaAEditable(acorde, p)] })).acordes[0]
      assert.ok(resumenAcordeBajo(guardado).includes('Sin'))
      assert.match(imprimirPizarra({ version: 2, elementos: [{ tipo: 'acorde', datos: guardado }] }), /Voces .+ · Sin/)
    }
    assert.deepEqual(bajo.propuestasDelModal(interpretarAcorde('C7'), { voces: '4', grupo: '1-3' }), [])
    assert.ok(bajo.propuestasDelModal(interpretarAcorde('B'), { voces: '1' }).every(v => v.principal[0].clase === 11))
    const manual = bajo.editor.editarCelda({ ...bajo.editor.crearAcorde(), trastes: ['9','10','11','12'] }, 0, 3, false)
    const transportado = bajo.trasladarVoces(manual, 1)
    assert.equal(transportado.trastes[0], '13')
    assert.equal(transportado.posiciones.length, cantidad)
    assert.deepEqual(transportado.contexto, contexto)
  })

  test(instrumento + ' · documentos mixtos, legado, preferencias y PDF mantienen el instrumento por elemento', () => {
    const anterior = guardarNotas({ texto: 'Mi letra', acordes: [guitarra.editor.crearAcorde()] })
    const arpegio = { id: 'a', contexto, calidad: 'maj7', tonica: 'Db', escalaReferencia: { tonica: 'Db', tipo: 'mayor' } }
    const arreglo = guardarNotas({ ...leerNotas(anterior), arpegios: [arpegio] })
    const tema = { notas: anterior, nombre: 'Texto', arreglo_v2: arreglo }
    const escalas = [{ id: 'e', contexto, tonica: 'C#', tipo: 'dorico' }]
    const original = structuredClone(tema)
    assert.equal(representacionInicial({ principal: instrumento }), bajo)
    assert.equal(representacionDe(leerNotas(anterior).acordes[0]), guitarra)
    assert.equal(guardarNotas(leerNotas(notasActivas(tema))), arreglo)
    const copia = copiarMusicaAPizarra(prepararMusicaTema(tema, escalas))
    const documento = normalizarPizarra(JSON.parse(JSON.stringify(documentoPizarra(copia))))
    assert.equal(documento.version, 2)
    const mixto = structuredClone(documento)
    delete mixto.elementos.at(-1).datos.contexto
    const storage = { setItem(_, texto) { this.texto = texto }, getItem() { return this.texto } }
    guardarTrabajoPizarra(storage, mixto, { id: 'p', titulo: 'Mixta', revision: 1, base: mixto })
    const borrador = leerTrabajoPizarra(storage)
    assert.equal(cambiosPizarra(borrador.datos, borrador.proyecto), false)
    assert.deepEqual(transponerPizarra(documento, 1).elementos.map(e => e.datos.contexto.instrumento), [instrumento,instrumento,'guitarra'])
    assert.throws(() => normalizarPizarra({ version: 3, elementos: [] }))
    const vistas = new Map([['a', { referenciaActiva: true, patrones: [1, 3],
      grafico: { claveVista: 'Db:maj7', modo: 'Grados', gradosDestacados: [3], patronesDestacados: [] } }]])
    try {
      for (const idioma of Object.keys(idiomas)) for (const notacion of ['latina', 'americana']) {
        elegirIdioma(idioma)
        elegirNotacion(notacion)
        const pdf = imprimirTema(contenidoTemaPDF(tema, escalas), ['escala', 'acordes'], 'vertical', vistas)
        assert.match(pdf, /class="nota-referencia"/)
        assert.match(pdf, /data-grado="3"/)
        for (const html of [pdf, imprimirPizarra(documento)]) {
          assert.ok(html.includes('<p class="diagrama-instrumento">' + tr('Bajo') + '</p>'))
          assert.ok(html.includes(notacion === 'latina' ? 'Rebmaj7' : 'Dbmaj7'))
          assert.match(html, /class="traste">20</)
          assert.ok(html.includes(cantidad === 5 ? 'y2="109"' : 'y2="89"'))
        }
      }
    } finally { elegirIdioma('es'); elegirNotacion('americana') }
    assert.deepEqual(tema, original)
  })
}

test('Si0, su octava y el paso entre la quinta y la cuarta cuerda conservan el registro', () => {
  const contexto = { instrumento: 'bajo5', afinacion: 'estandar' }
  const { editor, diapason, digitaciones: d, patronesArpegio, patronesEscala } = representacionDe({ contexto })
  assert.deepEqual([0, 1, 5, 12, 20].map(t => diapason.nota(4, t)), ['B', 'C', 'E', 'B', 'G'])
  for (const mapa of [patronesEscala('B', 'mayor'), patronesArpegio({ tonica: 'B', calidad: 'maj7' })]) {
    assert.ok(mapa.get(1).has('4:0'))
    assert.ok(mapa.get(1).has('4:12'))
  }
  const original = d.digitacionOriginal('', 1)
  const origen = { fila: 1, traste: 0 }
  assert.deepEqual(d.alternativasDigitacion(original, 0, origen), [{ fila: 0, traste: 5 }])
  assert.deepEqual(d.alternativasDigitacion(original, 0, { fila: 0, traste: 1 }), [])
  const digitacion = d.sustituirPosicion(original, 0, origen, { fila: 0, traste: 5 })
  assert.ok(d.validarDigitacion('', 1, digitacion))
  const cuatro = representacionInicial({ principal: 'bajo4' }).digitaciones
  assert.ok(!cuatro.validarDigitacion('', 1, digitacion))
  const fila = { usuario_id: 'u', calidad: '', patron: 1, revision: crypto.randomUUID() }
  const cache = preferenciasValidas([
    { ...fila, contexto, digitacion },
    { ...fila, contexto: { ...contexto, instrumento: 'bajo4' }, digitacion: cuatro.digitacionOriginal('', 1) },
    { ...fila, digitacion: guitarra.digitaciones.digitacionOriginal('', 1) },
  ], 'u')
  assert.equal(cache.size, 3)
  assert.deepEqual(cache.get(d.claveDigitacion('', 1)).digitacion, digitacion)
  const base = { ...editor.crearAcorde(), nombre: 'B', trastes: ['1', '2', '3', '4'] }
  const aire = editor.editarCelda(editor.editarCelda(base, 4, 0, false), 4, 0, false)
  const marcada = editor.editarCelda(aire, 4, 0, true, true)
  const arreglo = guardarNotas({ texto: 'Ensayo', acordes: [marcada] })
  const guardada = leerNotas(arreglo).acordes[0]
  assert.deepEqual(guardada, marcada)
  assert.equal(vistaAcorde(guardada).filas[4].abierta.nota, 'B')
  const transportada = representacionDe(guardada).trasladarVoces(guardada, 1)
  assert.equal(vistaAcorde(transportada).filas[4].celdas[0].nota, 'C')
  assert.equal(transportada.tonica.cuerda, 4)
  assert.throws(() => editor.normalizarAcorde({ ...marcada, posiciones: marcada.posiciones.slice(1) }))
  for (const principal of ['guitarra', 'bajo4', 'bajo5']) {
    const secundarios = ['guitarra', 'bajo4', 'bajo5'].filter(id => id !== principal)
    const perfil = leerPerfil({ user_metadata: { perfilMusical: { principal, secundarios } } })
    assert.deepEqual(perfil.secundarios, secundarios)
    assert.equal(representacionInicial(perfil).diapason.cuerdas.length, { guitarra: 6, bajo4: 4, bajo5: 5 }[principal])
    assert.equal(representacionDe(leerNotas(arreglo).acordes[0]).diapason, diapason)
  }
})
