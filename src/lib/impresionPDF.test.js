import assert from 'node:assert/strict'
import test from 'node:test'
import { contenidoTemaPDF, imprimirPizarra, imprimirSetlist, imprimirTema, seccionesDisponiblesPDF } from './impresionPDF.js'
import { crearAcorde, guardarNotas } from './notasConAcordes.js'

test('setlist imprime fecha, lugar y apariciones repetidas en su orden exacto', () => {
  const html = imprimirSetlist({ title: 'Repertorio <prueba>', date: '2026-11-11', place: 'Sala',
    items: [{ nombre: 'Segundo' }, { nombre: 'Primero', artista: 'Banda' }, { nombre: 'Segundo' }] })
  assert.doesNotMatch(html, /class="marca"/)
  assert.match(html, /size: A4 portrait/)
  assert.match(html, /miércoles, 11 de noviembre de 2026/)
  assert.match(html, /Repertorio &lt;prueba&gt;/)
  assert.match(html, />Sala</)
  assert.deepEqual([...html.matchAll(/class="numero">(\d+)\.<\/span><div><p><strong>(.*?)</g)].map(m => m.slice(1)),
    [['1', 'Segundo'], ['2', 'Primero'], ['3', 'Segundo']])
})

test('la letra y la estructura conservan el ancla dentro de la palabra, la repetición y las notas', () => {
  const letra = 'Sigo cantando'
  const tema = { nombre: 'Tema', letra, percusion: '4/4\nAcento', notas: guardarNotas({ acordes: [{ id: 'am', nombre: 'Am' }] }),
    estructura: JSON.stringify({ version: 1, bloques: [{ id: 'verso', tipo: 'verso', letra, repeticiones: 3, nota: 'Solo',
      anclas: [{ id: 'literal', nombre: 'D/F♯', posicion: 0 }, { id: 'ancla', acordeId: 'am', posicion: 8 }] }] }) }
  const contenido = contenidoTemaPDF(tema)
  const html = imprimirTema(contenido, ['letra', 'estructura', 'percusion'], 'apaisado')
  assert.match(html, /size: A4 landscape/)
  assert.equal([...html.matchAll(/can<span class="silaba">t<span class="cifrado"[^>]*>Am<\/span><\/span>ando/g)].length, 2)
  assert.equal([...html.matchAll(/<span class="silaba">S<span class="cifrado"[^>]*>D\/F♯<\/span><\/span>igo/g)].length, 2)
  const sinDiagramas = imprimirTema(contenidoTemaPDF({ ...tema, notas: '' }), ['letra', 'estructura'])
  assert.equal([...sinDiagramas.matchAll(/D\/F♯<\/span>/g)].length, 2)
  assert.match(html, /1\. VERSO<\/span><span class="repite">×3/)
  assert.match(html, /Solo/)
  assert.match(html, /4\/4\nAcento/)
  assert.equal(seccionesDisponiblesPDF(contenido).escala, false)
  assert.throws(() => imprimirTema(contenido, ['escala']), /al menos una sección/)
})

test('la pizarra imprime la digitación manual y las marcas almacenadas', () => {
  const acorde = { ...crearAcorde(), nombre: 'Posición propia', trastes: ['3', '', '8', '12'] }
  acorde.posiciones[0][2] = 'presionada'
  acorde.posiciones[1][0] = 'aire'
  acorde.posiciones[2][0] = 'muteada'
  acorde.posiciones[5][3] = 'presionada'
  acorde.tonica = { cuerda: 0, traste: 2 }
  acorde.opcional = { cuerda: 1, traste: 0 }
  acorde.bajo = { cuerda: 5, traste: 3 }
  const escala = { tonica: 'Eb', tipo: 'dorico', resaltado: { acordes: [{ id: 'b', nombre: 'Bb7', tonica: 'Eb' }], seleccionado: 'b' } }
  const pizarra = { elementos: [{ tipo: 'escala', datos: escala }, { tipo: 'acorde', datos: acorde }] }
  const html = imprimirPizarra(pizarra, { titulo: 'Ensayo <acústico>', fecha: '2026-11-11' })
  assert.match(html, /size: A4 landscape/)
  assert.match(html, /<main class="hoja"><header class="cabecera cabecera-pizarra"><h1>Ensayo &lt;acústico&gt;<\/h1><\/header><section>/)
  assert.doesNotMatch(html, /2026|noviembre|Pizarra musical|>YDALE</)
  assert.match(html, /Eb · Dórico/)
  assert.match(html, /Acorde destacado: Bb7/)
  assert.match(html, /class="traste">12</)
  assert.match(html, /class="muteada">×</)
  assert.match(html, /class="bajo">B</)
  assert.match(html, /stroke-dasharray="4 2"/)
  assert.match(html, /aria-label="Posición propia"/)
  for (const proyecto of [null, { titulo: '   ' }]) {
    const borrador = imprimirPizarra(pizarra, proyecto)
    assert.doesNotMatch(borrador, /<header\b|<h1\b/)
    assert.match(borrador, /<main class="hoja"><section><h2>Acordes<\/h2>/)
    assert.match(borrador, /aria-label="Posición propia"/)
  }
})

test('cada diapasón conserva su vista en las dos exportaciones, incluso al combinar filtros', () => {
  const escala = { id: 'e', tonica: 'G#', tipo: 'mayor' }
  const arpegios = [
    { id: 'a', tonica: 'G#', calidad: 'maj7', escalaReferencia: { tonica: 'G#', tipo: 'mayor' } },
    { id: 'b', tonica: 'D', calidad: 'm' },
  ]
  const tema = { nombre: 'Canción', artista: 'Banda', notas: guardarNotas({ arpegios }) }
  const contenido = contenidoTemaPDF(tema, [escala])
  const resaltado = { acordes: [{ id: 'chip', nombre: 'C#', tonica: 'G#' }], seleccionado: 'chip' }
  const vistas = new Map([
    ['e', { preferenciaEnarmonica: 'b', resaltado,
      grafico: { claveVista: 'G#:mayor', modo: 'Grados', gradosDestacados: [3, 7], patronesDestacados: [2, 4] } }],
    ['a', { preferenciaEnarmonica: 'b', referenciaActiva: true, patrones: [2],
      grafico: { claveVista: 'G#:maj7', modo: 'Notas', gradosDestacados: [5], patronesDestacados: [] } }],
    ['b', { grafico: { claveVista: 'D:m', modo: 'Grados', gradosDestacados: [3], patronesDestacados: [3] } }],
  ])
  assert.equal(seccionesDisponiblesPDF(contenido).acordes, true)
  const html = imprimirTema(contenido, ['escala', 'acordes'], 'vertical', vistas)
  assert.match(html, /<header class="cabecera cabecera-tema"><h1>Canción<\/h1><p class="dato">Banda<\/p><\/header>/)
  const extraerDiagramas = documento => [...documento.matchAll(/<figure class="diagrama diagrama-escala">([\s\S]*?)<\/figure>/g)].map(m => m[1])
  const [esc, conReferencia, sinReferencia] = extraerDiagramas(html)
  assert.match(esc, /Ab · Jónico/)
  assert.match(esc, /Acorde destacado: C#/)
  assert.match(esc, /class="nota"><circle[^>]*cx="56" cy="29"[^>]*\/><text[^>]*>6<\/text>/)
  assert.match(esc, /class="nota tenue" data-grado="7"><circle[^>]*cx="114" cy="29"[^>]*\/><text[^>]*>7<\/text>/)
  assert.match(esc, /data-grado="3"/)
  assert.match(conReferencia, /Arpegio · Abmaj7/)
  assert.match(conReferencia, /Composición: Ab · C · Eb · G<\/p>/)
  assert.match(conReferencia, /Escala de referencia: Ab mayor/)
  assert.match(conReferencia, /class="nota-referencia"/)
  assert.match(conReferencia, /class="nota" data-grado="5"><circle[^>]*cx="346" cy="29"[^>]*\/><text[^>]*>Eb<\/text>/)
  assert.match(sinReferencia, /Arpegio · Dm/)
  assert.match(sinReferencia, /Composición: 1 · ♭3 · 5<\/p>/)
  assert.doesNotMatch(sinReferencia, /class="nota-referencia"/)
  assert.match(sinReferencia, /class="nota tenue" data-grado="3"><circle[^>]*cx="56" cy="29"[^>]*\/><text[^>]*>♭3<\/text>/)
  assert.match(sinReferencia, /class="nota" data-grado="3"><circle[^>]*cx="317" cy="69"[^>]*\/><text[^>]*>♭3<\/text>/)

  const pizarra = { elementos: [{ tipo: 'escala', datos: { ...escala, resaltado } },
    ...arpegios.map(datos => ({ tipo: 'arpegio', datos }))] }
  assert.deepEqual(extraerDiagramas(imprimirPizarra(pizarra, null, 'apaisado', vistas)), [esc, conReferencia, sinReferencia])
  assert.deepEqual(extraerDiagramas(imprimirTema(contenido, ['acordes'], 'apaisado', vistas)), [conReferencia, sinReferencia])
  assert.match(imprimirTema(contenido, ['acordes']), /Arpegio · G#maj7/)
})
