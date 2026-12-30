import test from 'node:test'
import assert from 'node:assert/strict'
import { elegirIdioma, tr } from '../i18n/index.js'
import { leerPerfil } from './perfil.js'
import { cifrado, elegirNotacion } from './notacion.js'
import { CATALOGO_ACORDES, filtrarAcordes } from './catalogoAcordes.js'
import { interpretarAcorde } from './generadorAcordes.js'
import { contenidoTemaPDF, imprimirTema, imprimirPizarra, imprimirSetlist } from './impresionPDF.js'
import { transponerNombreAcorde } from './transposicion.js'

test('perfil opcional por cuenta, preferencias inválidas y valores históricos', () => {
  const defecto = leerPerfil({})
  assert.deepEqual(defecto, {
    nombre: '', proyecto: '', idioma: 'es', notacion: 'americana',
    principal: 'guitarra', secundarios: [], afinaciones: { guitarra: 'estandar' },
  })
  assert.deepEqual(leerPerfil({ user_metadata: { perfilMusical: { idioma: 'x', principal: 'otro' } } }), defecto)
  const otro = leerPerfil({ user_metadata: { perfilMusical: { idioma: 'en', proyecto: 'Letra' } } })
  assert.equal(otro.proyecto, 'Letra')
  assert.equal(otro.idioma, 'en')
  assert.deepEqual(leerPerfil({}), defecto)
})

test('ambos cifrados reconocen todo el catálogo y conservan inversiones', () => {
  elegirNotacion('latina')
  try {
    for (const { nombre } of CATALOGO_ACORDES) {
      assert.deepEqual(interpretarAcorde(cifrado(nombre)), interpretarAcorde(nombre), nombre)
    }
    assert.deepEqual(filtrarAcordes('Sol♭m'), filtrarAcordes('Gbm'))
    assert.equal(cifrado('F♯m7/B♭'), 'Fa♯m7/Si♭')
    assert.equal(cifrado('La prueba'), 'La prueba')
    assert.equal(cifrado(transponerNombreAcorde('Re/Fa#', 2)), 'Mi/Sol#')
  } finally { elegirNotacion('americana') }
})

test('idioma y cifrado independientes en los tres PDF, sin mutar contenido', () => {
  const escala = { id: 'e', tonica: 'D', tipo: 'mayor' }
  const arpegio = { id: 'a', tonica: 'G', calidad: '7' }
  const tema = {
    nombre: 'Letra', artista: 'Guardar', letra: 'La prueba',
    estructura: JSON.stringify({ version: 1, bloques: [{
      tipo: 'verso', id: 'v', letra: 'La prueba', anclas: [{ id: 'n', nombre: 'D/F#', posicion: 0 }],
    }] }),
    notas: JSON.stringify({ version: 1, texto: '', acordes: [], arpegios: [arpegio] }),
  }
  const contenido = contenidoTemaPDF(tema, [escala])
  const original = structuredClone(contenido)
  try {
    for (const idioma of ['es', 'en']) for (const formato of ['latina', 'americana']) {
      elegirIdioma(idioma)
      elegirNotacion(formato)
      const en = idioma === 'en'
      const latina = formato === 'latina'
      assert.equal(tr('Guardar'), en ? 'Save' : 'Guardar')
      const pdf = imprimirTema(contenido, ['estructura', 'escala', 'acordes'])
      assert.ok(pdf.includes('<h1>Letra</h1>') && pdf.includes('>Guardar</p>'))
      assert.ok(pdf.includes(latina ? '>Re/Fa#<' : '>D/F#<'))
      assert.ok(pdf.includes(en ? 'VERSE' : 'VERSO'))
      const pizarra = imprimirPizarra({ elementos: [{ tipo: 'escala', datos: escala }, { tipo: 'arpegio', datos: arpegio }] })
      for (const html of [pdf, pizarra]) {
        assert.ok(html.includes(latina ? 'Re · ' : 'D · '))
        assert.ok(html.includes(latina ? 'Sol7' : 'G7'))
        assert.ok(html.includes(en ? 'Ionian' : 'Jónico'))
      }
      const lista = imprimirSetlist({ title: 'Letra', date: '2026-12-30', items: [tema] })
      assert.ok(lista.includes(en ? 'December' : 'diciembre'))
      assert.deepEqual(contenido, original)
    }
  } finally { elegirIdioma('es'); elegirNotacion('americana') }
})
