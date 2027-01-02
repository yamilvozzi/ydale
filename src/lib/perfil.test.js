import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { elegirIdioma, idiomas, tr } from '../i18n/index.js'
import { leerPerfil } from './perfil.js'
import { cifrado, elegirNotacion } from './notacion.js'
import { CATALOGO_ACORDES, filtrarAcordes } from './catalogoAcordes.js'
import { interpretarAcorde } from './generadorAcordes.js'
import { contenidoTemaPDF, imprimirTema, imprimirPizarra, imprimirSetlist } from './impresionPDF.js'
import { transponerNombreAcorde } from './transposicion.js'

test('perfil opcional por cuenta, preferencias inválidas y valores históricos', () => {
  const defecto = leerPerfil({})
  assert.deepEqual(defecto, {
    nombre: '', proyecto: '', apariencia: 'oscuro', idioma: 'es', notacion: 'americana',
    principal: 'guitarra', secundarios: [], afinaciones: { guitarra: 'estandar', bajo4: 'estandar', bajo5: 'estandar', trompetaBb: 'Bb', saxoTenorBb: 'Bb' },
  })
  assert.deepEqual(leerPerfil({ user_metadata: { perfilMusical: { apariencia: 'x', idioma: 'x', principal: 'otro' } } }), defecto)
  const otro = leerPerfil({ user_metadata: { perfilMusical: { idioma: 'en', apariencia: 'claro', proyecto: 'Letra' } } })
  assert.equal(otro.apariencia, 'claro')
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

test('los catálogos de cada idioma conservan las claves y variables del español', () => {
  const variables = valor => (valor.match(/{{[^}]+}}/g) ?? []).sort()
  for (const modulo of ['acceso', 'interfaz', 'mensajes', 'musica']) {
    const leer = idioma => JSON.parse(readFileSync(new URL(`../i18n/${idioma}/${modulo}.json`, import.meta.url), 'utf8'))
    const base = leer('es')
    for (const idioma of Object.keys(idiomas)) {
      const catalogo = leer(idioma)
      assert.deepEqual(Object.keys(catalogo).sort(), Object.keys(base).sort(), idioma + '/' + modulo)
      for (const [clave, valor] of Object.entries(catalogo)) {
        assert.ok(valor.trim(), clave)
        assert.deepEqual(variables(valor), variables(base[clave]), idioma + '/' + clave)
      }
    }
  }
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
    const etiquetas = {
      es: ['Guardar', 'VERSO', 'Jónico', 'diciembre', '3ª'],
      en: ['Save', 'VERSE', 'Ionian', 'December', '3rd'],
      'pt-BR': ['Salvar', 'VERSO', 'Jônio', 'dezembro', '3ª'],
      fr: ['Enregistrer', 'COUPLET', 'Ionien', 'décembre', '3ᵉ'],
      'it-IT': ['Salva', 'STROFA', 'Ionico', 'dicembre', '3ª'],
    }
    for (const idioma of Object.keys(idiomas)) for (const formato of ['latina', 'americana']) {
      elegirIdioma(idioma)
      elegirNotacion(formato)
      const [guardar, verso, modo, mes, tercera] = etiquetas[idioma]
      assert.equal(tr('intervalo', { count: 3, ordinal: true }), tercera)
      assert.equal(leerPerfil({ user_metadata: { perfilMusical: { idioma } } }).idioma, idioma)
      const latina = formato === 'latina'
      assert.equal(tr('Guardar'), guardar)
      const pdf = imprimirTema(contenido, ['estructura', 'escala', 'acordes'])
      assert.ok(pdf.includes('<h1>Letra</h1>') && pdf.includes('>Guardar</p>'))
      assert.ok(pdf.includes(latina ? '>Re/Fa#<' : '>D/F#<'))
      assert.ok(pdf.includes(verso))
      const pizarra = imprimirPizarra({ elementos: [{ tipo: 'escala', datos: escala }, { tipo: 'arpegio', datos: arpegio }] })
      for (const html of [pdf, pizarra]) {
        assert.ok(html.includes(latina ? 'Re · ' : 'D · '))
        assert.ok(html.includes(latina ? 'Sol7' : 'G7'))
        assert.ok(html.includes(modo))
        assert.ok(html.includes(`<html lang="${idioma}">`))
      }
      const lista = imprimirSetlist({ title: 'Letra', date: '2026-12-30', items: [tema] })
      assert.ok(lista.includes(mes))
      assert.deepEqual(contenido, original)
    }
  } finally { elegirIdioma('es'); elegirNotacion('americana') }
})
