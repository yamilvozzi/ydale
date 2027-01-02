import { diagramaLlaves, marcoSaxo } from './llavesSaxo.js'
import { resumenAcordeBajo, vocesAcordeBajo } from './vistaAcordeBajo.js'
import { vistaElemento } from './espacioTrabajo.js'
import { claveAcordeTrompeta, vistaAcordeTrompeta, vistaTrompeta } from './vistaTrompeta.js'
import { esViento } from './instrumentos/registro.js'
import { cifrado } from './notacion.js'
import { idioma, region, tr } from '../i18n/index.js'
import { caracteresConPosicion, distribuirCarriles, versosConPosicion } from './anclasEstructura.js'
import { nombreAcordeBloque, ordenarBloques, seccionesBloque } from './bloquesPizarra.js'
import { acordesSueltos } from './bloquesRepertorio.js'
import { tituloEscala } from './escalas.js'
import { representacionDe, vistaAcorde } from './instrumentos/representacion.js'
import { leerEstructura, nombreBloque, separarParrafos } from './estructura.js'
import { notasActivas, leerNotas } from './notasConAcordes.js'
import { obtenerMarcadoresEscalaConAcorde } from './resaltadoEscala.js'
import { obtenerMarcadoresArpegio, tituloArpegio } from './arpegios.js'
import { datosConGrafia } from './enarmoniaDiapason.js'
import { crearCapaReferencia, nombreEscalaReferencia } from './referenciaArpegio.js'
import { TIPOS_DIAPASON_PIZARRA } from './pizarra.js'
import { instrumentoBreve, vistaDiapason, nombreAcordeResaltado, vistaGraficoActual } from './vistaGraficoDiapason.js'

const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const texto = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => entidades[caracter])
const fechaEvento = () => new Intl.DateTimeFormat(region(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const estilos = `
  * { box-sizing: border-box }
  html { color-scheme: light; background: #fff; color: #171717 }
  body { margin: 0; font: 11pt/1.4 Arial, sans-serif }
  h1, h2, h3, p { margin: 0; overflow-wrap: anywhere }
  h1 { font-size: 23pt; line-height: 1.15; margin-bottom: 2mm }
  h2 { font-size: 13pt; margin: 5mm 0 2mm; break-after: avoid }
  h3 { font-size: 11pt; margin-bottom: 1.5mm; break-after: avoid }
  .cabecera { border-bottom: .6pt solid #777; padding-bottom: 3mm; margin-bottom: 4mm; break-inside: avoid }
  .cabecera-tema, .cabecera-pizarra { padding-bottom: 1.5mm; margin-bottom: 2mm }
  .cabecera-tema h1 { font-size: 19pt; margin-bottom: .5mm }
  .cabecera-pizarra h1 { font-size: 9.5pt; margin-bottom: 0 }
  :is(.cabecera-tema, .cabecera-pizarra) + section > h2:first-child,
  .hoja > section:first-child > h2:first-child { margin-top: 0 }
  .dato { color: #444; font-size: 9.5pt }
  .columnas { columns: 2; column-gap: 6mm }
  .ficha, .bloque, .estrofa, .diagrama { break-inside: avoid; margin: 0 0 2.5mm }
  .ficha, .bloque, .diagrama { border: .55pt solid #aaa; border-radius: 2mm; padding: 2mm 2.7mm }
  .ficha { list-style: none; display: flex; align-items: baseline; gap: 2.5mm }
  .numero { flex: none; min-width: 3ch; font-weight: bold; font-variant-numeric: tabular-nums }
  ol { margin: 0; padding: 0 }
  .bloque h3 { display: flex; justify-content: space-between; gap: 3mm }
  .repite { flex: none; font-weight: normal; color: #444 }
  .progresion { border: .55pt solid #aaa; border-radius: 2mm; padding: 2mm 2.7mm; margin-bottom: 2.5mm }
  .progresion h3 { display: flex; justify-content: space-between; gap: 3mm }
  .compases { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1mm; list-style: none }
  .compas { border: .55pt solid #aaa; border-radius: 1mm; padding: 1mm 2mm; break-inside: avoid }
  .indicacion { margin-top: 1.5mm }
  .pre { white-space: pre-wrap; overflow-wrap: anywhere }
  .letra { font: 10.5pt/1.45 "Courier New", monospace }
  .verso { white-space: pre; min-height: 1.45em; break-inside: avoid }
  .silaba { position: relative }
  .cifrado { position: absolute; left: 0; width: max-content; max-width: 24ch; line-height: 1.05; font-weight: bold; white-space: normal; overflow-wrap: anywhere }
  .fila-acordes { display: flex; gap: 3mm; break-inside: avoid; page-break-inside: avoid }
  .fila-acordes > .diagrama { min-width: 0; flex: 0 0 calc((100% - 3mm) / 2) }
  .apaisado .fila-acordes > .diagrama { flex-basis: calc((100% - 6mm) / 3) }
  .diagrama svg { display: block; width: 100%; height: auto; overflow: visible }
  .pistones svg.llaves { width: 17mm; height: 39mm }
  .pistones { display: flex; flex-wrap: wrap; justify-content: center; gap: 2mm; margin: 2mm 0 }
  .pistones-acorde { flex-wrap: wrap; gap: 1mm }
  .pistones > div { display: grid; justify-items: center; gap: 1mm; min-width: 13mm; font-size: 10pt }
  .pistones-acorde > div { min-width: 11mm }
  .pistones i { border-radius: 50%; border: 1pt solid #222; width: 3.6mm; height: 3.6mm }
  .pistones .presionado { border: 1.8mm solid #00555a; print-color-adjust: exact }
  .diagrama h3 { text-align: center; margin-bottom: 0 }
  .diagrama-instrumento { text-align: center; color: #555; font-size: 8pt; margin-bottom: 1.5mm }
  .diagrama-escala { margin-inline: auto }
  .apaisado .diagrama-escala { max-width: 230mm }
  .fila-acordes .diagrama svg { max-height: 44mm }
  .diagrama svg text { fill: #171717; font: 10px Arial, sans-serif }
  .diagrama svg .traste { fill: #444; font-size: 11px }
  .diagrama svg .bajo { font-size: 9px; font-weight: bold }
  .diagrama svg .muteada { font-size: 16px; font-weight: bold }
  .diagrama svg .nota {
    --relleno: #a1cfc9;
    --borde: #4f7c76;
    --rotulo: #242424;
  }
  .diagrama svg .nota-tonica { --relleno: #f5bb86; --borde: #a45f2b }
  .diagrama svg .nota-blues { --relleno: #a5c9df; --borde: #49718a }
  .diagrama svg .nota[data-grado="3"] { --relleno: #d3bce9; --borde: #80629c }
  .diagrama svg .nota[data-grado="5"] { --relleno: #b5dba5; --borde: #587e47 }
  .diagrama svg .nota[data-grado="7"] { --relleno: #f4df91; --borde: #8b7329 }
  /* El blanco del papel despeja las cuerdas detrás de los rótulos sin agregar color al interior. */
  .diagrama svg .nota.tenue, .diagrama svg .nota-opcional { --relleno: #fff }
  .diagrama svg .tenue { --rotulo: #4a4a4a }
  .diagrama svg .nota-centro { fill: var(--relleno); stroke: var(--borde) }
  .diagrama svg .nota-anillo { fill: #fff; stroke: var(--borde) }
  .diagrama svg .nota text { fill: var(--rotulo); font-size: 10.5px; font-weight: bold }
  .diagrama svg .nota .bajo { fill: #171717; font-size: 9px; paint-order: stroke; stroke: #fff; stroke-width: 2px }
  .diagrama .referencia { margin-top: 1mm; font-size: 9pt; color: #444 }
  @media screen {
    body { background: #ececec }
    .barra { position: sticky; top: 0; left: 0; z-index: 1; display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: white; border-bottom: 1px solid #bbb }
    .barra button { min-height: 44px; border: 1px solid #333; border-radius: 6px; padding: 5px 12px; background: #222; color: white; font: inherit; cursor: pointer }
    .hoja { width: 210mm; margin: 16px auto; padding: 12mm; background: white; min-height: 60vh }
    .apaisado .hoja { width: 297mm }
  }
  @media print { .barra { display: none !important } }
`

function documento(titulo, subtitulos, cuerpo, orientacion, tipo) {
  const apaisado = orientacion === 'apaisado'
  const esSetlist = tipo === 'setlist'
  // Ocupar sólo el margen superior conserva la numeración nativa en el pie.
  const margenSuperior = esSetlist ? '' : '@top-left { content: " " } @top-center { content: " " } @top-right { content: " " }'
  const datos = subtitulos.filter(Boolean).map(dato => `<p class="dato">${texto(dato)}</p>`).join('')
  const cabecera = tipo === 'pizarra' && !titulo ? '' :
    `<header class="cabecera cabecera-${tipo}"><h1>${texto(titulo)}</h1>${datos}</header>`
  return `<!doctype html><html lang="${idioma()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${texto(titulo)}</title>
    <style>@page { size: A4 ${apaisado ? 'landscape' : 'portrait'}; margin: 12mm; ${margenSuperior} }${estilos}</style></head>
    <body class="${apaisado ? 'apaisado' : 'vertical'}"><div class="barra"><button type="button" onclick="window.print()">${tr('Imprimir / Guardar como PDF')}</button></div>
    <main class="hoja">${cabecera}${cuerpo}</main></body></html>`
}

export function abrirImpresionPDF(html) {
  const vista = window.open('about:blank', '_blank')
  if (!vista) throw new Error(tr('El navegador bloqueó la vista de impresión. Permití las ventanas emergentes para {{aplicacion}} e intentá de nuevo.'))
  vista.opener = null
  vista.document.open()
  vista.document.write(html)
  vista.document.close()
}

export function imprimirSetlist(setlist) {
  const fecha = setlist.date && new Date(`${setlist.date}T12:00:00Z`)
  const items = setlist.items ?? []
  const fichas = items.map((tema, i) => `<li class="ficha"><span class="numero">${i + 1}.</span><div><p><strong>${texto(tema.nombre)}</strong></p>${tema.artista ? `<p class="dato">${texto(tema.artista)}</p>` : ''}</div></li>`).join('')
  return documento(setlist.title, [fecha && Number.isFinite(+fecha) ? fechaEvento().format(fecha) : '', setlist.place, tr('cantidadTemas', { count: items.length })],
    items.length ? `<ol class="${items.length > 12 ? 'columnas' : ''}">${fichas}</ol>` : '<p>' + tr('Sin temas.') + '</p>', 'vertical', 'setlist')
}

const linea = (x1, y1, x2, y2, grosor = 1) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#808080" stroke-width="${grosor}"/>`
const rotulo = (x, y, valor, clase = '') => {
  const ajuste = !clase && valor.length > 2 ? ' textLength="15" lengthAdjust="spacingAndGlyphs"' : ''
  return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" class="${clase}"${ajuste}>${texto(valor)}</text>`
}

function marcador(x, y, { nota, etiquetaIntervalo, gradoDestacado, esTonica, esOpcional, esNotaBlues, esAtenuada, esBajo, esReferencia }) {
  if (esReferencia) {
    return `<circle class="nota-referencia" cx="${x}" cy="${y}" r="6.7" fill="#fff" stroke="#666" stroke-width="1.1"/>`
  }
  const etiqueta = etiquetaIntervalo ?? cifrado(nota)
  const radio = etiqueta ? 9 : 4
  const clase = ['nota', esTonica && 'nota-tonica', esNotaBlues && 'nota-blues', esOpcional && 'nota-opcional', esAtenuada && 'tenue'].filter(Boolean).join(' ')
  const exterior = esTonica ? `<circle class="nota-anillo" cx="${x}" cy="${y}" r="${radio + 2.5}"/>` : ''
  const borde = esOpcional ? ' stroke-dasharray="4 2"' : esNotaBlues ? ' stroke-dasharray="2 1"' : ''
  const grado = gradoDestacado ? ` data-grado="${gradoDestacado}"` : ''
  const punto = `<circle class="nota-centro" cx="${x}" cy="${y}" r="${radio}"${borde}/>`
  return `<g class="${clase}"${grado}>${exterior}${punto}${etiqueta ? rotulo(x, y, etiqueta) : ''}${esBajo ? rotulo(x + 13, y - 7, 'B', 'bajo') : ''}</g>`
}

function encabezadoDiagrama(datos, titulo, detalle) {
  const etiqueta = instrumentoBreve(datos) + (detalle ? ' · ' + detalle : '')
  return '<h3>' + texto(titulo) + '</h3><p class="diagrama-instrumento">' + texto(etiqueta) + '</p>'
}

function columnaPistones(nota, principal, secundaria) {
  if (nota.llaves !== undefined) {
    const llaves = diagramaLlaves(nota.llaves).map(({ cx, cy, rx, ry, transform, activa }) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="${transform}" fill="${activa ? '#00555a' : 'none'}"/>`).join('')
    return '<div><b>' + texto(principal) + '</b><small>' + texto(secundaria) +
      '</small><svg class="llaves" viewBox="' + marcoSaxo + '" stroke="#555" stroke-width="1.5">' + llaves + '</svg></div>'
  }
  const filas = nota.pistones.map(p => '<i class="' + (p ? 'presionado' : 'libre') + '"></i>').join('')
  return '<div><b>' + texto(principal) + '</b><small>' + texto(secundaria) + '</small>' +
    filas + '<small>H' + nota.parcial + '</small></div>'
}

function diagramaTrompeta(datos, grafico, referencia) {
  const { titulo, lectura, notas, leyenda, guia } = vistaTrompeta(datos, grafico, referencia)
  const columnas = notas.map(n => columnaPistones(n, n.principal, n.secundaria))
  return '<figure class="diagrama diagrama-escala">' + encabezadoDiagrama(datos, titulo, lectura) +
    '<div class="pistones">' + columnas.join('') + '</div><p class="referencia">' + texto(leyenda) +
    '</p>' + (guia ? '<p class="referencia">' + texto(tr('Escala de referencia') + ' · ' + guia) + '</p>' : '') + '</figure>'
}

function diagramaEscala(escala, vista) {
  const resaltado = escala.resaltado ?? vista?.resaltado
  const chip = resaltado?.acordes.find(a => a.id === resaltado.seleccionado)
  const acorde = chip && nombreAcordeResaltado(chip, escala.tonica)
  const visible = datosConGrafia(escala, vista?.preferenciaEnarmonica)
  const notas = obtenerMarcadoresEscalaConAcorde(visible.tonica, visible.tipo, acorde)
  const grafico = vistaGraficoActual(`${escala.tonica}:${escala.tipo}`, vista?.grafico)
  if (esViento(escala)) return diagramaTrompeta(visible, grafico)
  const adaptador = representacionDe(escala)
  const patrones = adaptador.patronesEscala(escala.tonica, escala.tipo, adaptador.diapason.completos)
  const vistaActual = vistaDiapason(adaptador, notas, grafico, patrones, grafico.patronesDestacados)
  return diagramaDiapason(escala, tituloEscala(visible), vistaActual, acorde ? tr('Acorde destacado: {{v0}}', { v0: cifrado(acorde) }) : '')
}

function diagramaArpegio(datos, vista, preferencias) {
  const arpegio = datosConGrafia(datos, vista?.preferenciaEnarmonica)
  const notas = obtenerMarcadoresArpegio(arpegio)
  const grafico = vistaGraficoActual(`${datos.tonica}:${datos.calidad}`, vista?.grafico)
  if (esViento(datos)) return diagramaTrompeta(arpegio, grafico, vista?.referenciaActiva)
  const composicion = [...notas.values()].map(marca => grafico.modo === 'Grados' ? marca.intervalo : cifrado(marca.nota)).join(' · ')
  const referenciaActiva = vista?.referenciaActiva && arpegio.escalaReferencia
  const seleccion = arpegio.escalaReferencia ? vista?.patrones ?? [] : grafico.patronesDestacados
  const adaptador = representacionDe(datos)
  const maximo = adaptador.diapason.completos
  const patrones = adaptador.patronesArpegio(datos, maximo, preferencias)
  const capaReferencia = referenciaActiva ? crearCapaReferencia(arpegio, notas, seleccion, maximo, preferencias) : undefined
  const referencia = referenciaActiva ? nombreEscalaReferencia(arpegio.escalaReferencia) : ''
  return diagramaDiapason(datos, tituloArpegio(arpegio), vistaDiapason(adaptador, notas, grafico, patrones, seleccion, capaReferencia), tr('Composición: {{v0}}', { v0: composicion }), referencia)
}

function diagramaDiapason(datos, titulo, { diapason, obtenerMarcador }, referencia, escalaReferencia) {
  const ultima = diapason.cuerdas.length - 1
  const paso = 29
  const x = traste => 27 + traste * paso
  const y = cuerda => 29 + cuerda * 20
  const fin = x(diapason.completos) + paso / 2
  const inicio = x(0) - paso / 2
  const margen = 8
  const cuerdas = diapason.cuerdas.map(({ cuerda }) => linea(x(0), y(cuerda), fin, y(cuerda)) +
    Array.from({ length: diapason.completos + 1 }, (_, traste) => {
      const punto = obtenerMarcador(cuerda, traste, diapason.nota(cuerda, traste))
      return punto ? marcador(x(traste), y(cuerda), punto) : ''
    }).join(''))
  const trastes = Array.from({ length: diapason.completos + 1 }, (_, i) => {
    const borde = x(i) + paso / 2
    return linea(borde, y(0), borde, y(ultima), i === 0 ? 2 : 1)
  })
  const numeros = [0, ...diapason.referencias, diapason.completos].map(n => rotulo(x(n), 9, n, 'traste'))
  const puntos = diapason.referencias.flatMap(traste => diapason.puntos[traste].map(cuerda =>
    `<circle class="punto-traste" cx="${x(traste)}" cy="${(y(cuerda) + y(cuerda + 1)) / 2}" r="2.5" fill="#aaa"/>`,
  ))
  return `<figure class="diagrama diagrama-escala">${encabezadoDiagrama(datos, titulo)}<svg viewBox="${inicio - margen} 0 ${fin - inicio + 2 * margen} ${y(ultima) + 14}" role="img" aria-label="${texto(titulo)}">${trastes.join('')}${numeros.join('')}${puntos.join('')}${cuerdas.join('')}</svg>${referencia ? `<p class="referencia">${texto(referencia)}</p>` : ''}${escalaReferencia ? `<p class="referencia">${tr('Escala de referencia')}: ${texto(escalaReferencia)}</p>` : ''}</figure>`
}

function diagramaAcordeTrompeta(acorde, vista) {
  const grafico = vistaGraficoActual(claveAcordeTrompeta(acorde), vista?.grafico)
  const { titulo, lectura, notas } = vistaAcordeTrompeta(acorde, grafico)
  const columnas = notas.map(n => columnaPistones(n, n.nombre, n.intervalo))
  return '<figure class="diagrama">' + encabezadoDiagrama(acorde, titulo, lectura) +
    '<p class="diagrama-instrumento">' + texto(tr('Referencia armónica · Una nota por vez')) +
    '</p><div class="pistones pistones-acorde">' + columnas.join('') + '</div></figure>'
}

function diagramaAcorde(acorde, vistas) {
  if (esViento(acorde)) return diagramaAcordeTrompeta(acorde, vistaElemento(vistas, acorde))
  const titulo = cifrado(acorde.nombre) || tr('Acorde sin nombre')
  const voces = vocesAcordeBajo(acorde)
  const resumen = resumenAcordeBajo(acorde, voces)
  const vista = vistaAcorde(acorde)
  const ultima = vista.filas.length - 1
  const x = indice => 49 + indice * 43
  const y = cuerda => 29 + cuerda * 21
  const fin = x(vista.trastes.length - 1) + 21.5
  const cuerdas = vista.filas.map(({ abierta, celdas }, cuerda) => {
    const marcaAbierta = abierta?.estado === 'aire' ? marcador(14, y(cuerda), abierta)
      : abierta?.estado === 'muteada' ? rotulo(14, y(cuerda), '×', 'muteada') : ''
    const pisadas = celdas.map((celda, columna) =>
      celda.estado === 'presionada' ? marcador(x(columna), y(cuerda), celda) : ''
    ).join('')
    return linea(27.5, y(cuerda), fin, y(cuerda)) + marcaAbierta + pisadas
  })
  const trastes = linea(27.5, y(0), 27.5, y(ultima), 2) + vista.trastes.map((n, i) =>
    linea(x(i) + 21.5, y(0), x(i) + 21.5, y(ultima)) + rotulo(x(i), 9, n, 'traste')).join('')
  return `<figure class="diagrama">${encabezadoDiagrama(acorde, titulo, voces.length === 1 ? tr('Una voz') : '')}<svg viewBox="0 0 ${fin + 8} ${y(ultima) + 14}" role="img" aria-label="${texto(titulo)}">${trastes}${cuerdas.join('')}</svg>${resumen ? '<p class="referencia">' + texto(resumen) + '</p>' : ''}</figure>`
}

function grupoAcordes(acordes, orientacion, vistas) {
  const referencias = [
    acordes.some(a => a.tonica) && tr('Doble círculo: tónica'),
    acordes.some(a => a.opcional) && tr('Círculo discontinuo: nota opcional'),
    acordes.some(a => a.bajo) && tr('B: bajo'),
    acordes.some(a => a.posiciones?.some(fila => fila.includes('muteada'))) && tr('×: cuerda muteada'),
  ].filter(Boolean)
  const columnas = orientacion === 'apaisado' ? 3 : 2
  const filas = []
  for (let i = 0; i < acordes.length; i += columnas) {
    filas.push(`<div class="fila-acordes">${acordes.slice(i, i + columnas).map(acorde => diagramaAcorde(acorde, vistas)).join('')}</div>`)
  }
  return `${referencias.length ? `<p class="dato" style="margin-bottom:2mm;break-after:avoid">${referencias.join(' · ')}</p>` : ''}${filas.join('')}`
}

export function imprimirPizarra(pizarra, proyecto, orientacion = 'apaisado', vistasDiapasones, preferencias) {
  const diagramas = pizarra.elementos.filter(({ tipo }) => TIPOS_DIAPASON_PIZARRA.includes(tipo))
  const hayArpegios = diagramas.some(({ tipo }) => tipo === 'arpegio')
  const hayEscalas = diagramas.some(({ tipo }) => tipo === 'escala')
  const tituloDiagramas = hayArpegios ? (hayEscalas ? tr('Escalas y arpegios') : tr('Arpegios')) : tr('Escalas')
  const acordes = pizarra.elementos.filter(e => e.tipo === 'acorde').map(e => e.datos)
  const bloques = ordenarBloques(pizarra.elementos.filter(e => e.tipo === 'bloque').map(e => e.datos))
  const secciones = [
    bloques.length ? `<section><h2>${tr('Bloques musicales')}</h2>${bloques.map(imprimirBloquePizarra).join('')}</section>` : '',
    acordes.length ? `<section><h2>${tr('Acordes')}</h2>${grupoAcordes(acordes, orientacion, vistasDiapasones)}</section>` : '',
    diagramas.length ? `<section><h2>${tituloDiagramas}</h2>${diagramas.map(({ tipo, datos }) => {
      const vista = vistaElemento(vistasDiapasones, datos)
      return tipo === 'arpegio' ? diagramaArpegio(datos, vista, preferencias) : diagramaEscala(datos, vista)
    }).join('')}</section>` : '',
  ]
  return documento(proyecto?.titulo?.trim(), [], secciones.join(''), orientacion, 'pizarra')
}

function imprimirBloquePizarra(bloque) {
  const libre = bloque.tipo === 'libre'
  const partes = seccionesBloque(bloque)
  const orden = acordes => acordes.map(entrada => texto(cifrado(nombreAcordeBloque(entrada)))).join(' · ')
  const contenido = libre ? `<p>${orden(partes[0])}</p>` : `<ol class="compases">${partes.map((acordes, i) =>
    `<li class="compas"><span class="dato">${i + 1}</span><p>${orden(acordes)}</p></li>`,
  ).join('')}</ol>`
  return `<article class="progresion"><h3><span>${texto(bloque.titulo || (libre ? tr('Libre') : tr('Bloque musical')))}</span><span class="repite">×${bloque.repeticiones}</span></h3>${contenido}</article>`
}

export function contenidoTemaPDF(tema, escalas = []) {
  const { acordes, arpegios = [], bloquesAcordes = [] } = leerNotas(notasActivas(tema))
  let bloques = [], estructuraIncompatible = false
  try { bloques = leerEstructura(tema.estructura, acordes).bloques }
  catch { estructuraIncompatible = true }
  return { tema, escalas, acordes, arpegios, bloquesAcordes, bloques, estructuraIncompatible }
}

function diagramasTema(contenido, orientacion, vistasDiapasones) {
  const { acordes, bloquesAcordes = [] } = contenido
  if (!bloquesAcordes.length) return grupoAcordes(acordes, orientacion, vistasDiapasones)
  const porId = new Map(acordes.map(a => [a.id, a]))
  const bloques = ordenarBloques(bloquesAcordes).map(bloque => {
    const libre = bloque.tipo === 'libre'
    const partes = seccionesBloque(bloque).map((lista, i) => {
      const diagramas = grupoAcordes(lista.map(a => porId.get(a.id)).filter(Boolean), orientacion, vistasDiapasones)
      return libre ? diagramas : `<div><h3>${tr('Compás')} ${i + 1}</h3>${diagramas}</div>`
    }).join('')
    return `<article class="progresion"><h3><span>${texto(bloque.titulo || (libre ? tr('Libre') : tr('Bloque de acordes')))}</span><span class="repite">×${bloque.repeticiones}</span></h3>${partes}</article>`
  }).join('')
  const sueltos = acordesSueltos(contenido)
  return `${bloques}${sueltos.length ? `<h3>${tr('Acordes sueltos')}</h3>${grupoAcordes(sueltos, orientacion, vistasDiapasones)}` : ''}`
}

export const SECCIONES_PDF = [
  ['letra', 'Letra con acordes'], ['estructura', 'Estructura'], ['escala', 'Escala'],
  ['percusion', 'Percusión'], ['acordes', 'Diagramas de acordes'],
]

export function seccionesDisponiblesPDF({ tema, escalas, acordes, arpegios = [], bloques }) {
  return {
    letra: Boolean(tema.letra?.trim() || bloques.some(bloque => bloque.letra || bloque.anclas?.length)),
    estructura: bloques.length > 0,
    escala: escalas.length > 0,
    percusion: Boolean(tema.percusion?.trim()),
    acordes: acordes.length > 0 || arpegios.length > 0,
  }
}

function versoAnclado(verso, anclas, ancho) {
  const caracteres = caracteresConPosicion(verso.texto).map(c => ({ ...c, posicion: c.posicion + verso.inicio }))
  caracteres.push({ caracter: '\u200b', posicion: verso.fin })
  const enVerso = anclas.filter(a => a.posicion >= verso.inicio && a.posicion <= verso.fin)
  const margen = enVerso.reduce((max, a) => Math.max(max, Math.min(a.nombre.length, 24)), 0)
  const maximo = ancho - margen
  const lineas = []
  for (let inicio = 0; inicio < caracteres.length;) {
    let fin = Math.min(inicio + maximo, caracteres.length)
    if (fin < caracteres.length) {
      const espacio = caracteres.slice(inicio, fin).findLastIndex(c => /\s/.test(c.caracter))
      if (espacio > maximo / 2) fin = inicio + espacio + 1
    }
    const tramo = caracteres.slice(inicio, fin)
    const rotulos = enVerso.flatMap(a => {
      const izquierda = tramo.findIndex(c => c.posicion === a.posicion)
      return izquierda < 0 ? [] : [{ ...a, izquierda, derecha: izquierda + Math.min(a.nombre.length, 24) }]
    })
    const { carriles, cantidad } = distribuirCarriles(rotulos)
    const altos = Array(cantidad).fill(0)
    for (const a of rotulos) altos[carriles[a.id]] = Math.max(altos[carriles[a.id]], Math.ceil(a.nombre.length / 24))
    const desplazamientos = altos.map((_, i) => altos.slice(0, i).reduce((a, b) => a + b, 0))
    const alto = altos.reduce((a, b) => a + b, 0)
    const escrito = tramo.map(c => {
      const cifrados = rotulos.filter(a => a.posicion === c.posicion)
      if (!cifrados.length) return texto(c.caracter)
      return `<span class="silaba">${texto(c.caracter)}${cifrados.map(a => `<span class="cifrado" style="bottom:calc(100% + ${desplazamientos[carriles[a.id]] * 1.15}em)">${texto(a.nombre)}</span>`).join('')}</span>`
    }).join('')
    lineas.push(`<div class="verso"${alto ? ` style="padding-top:${alto * 1.15}em"` : ''}>${escrito}</div>`)
    inicio = fin
  }
  return lineas.join('')
}

function letraAnclada(letra, anclas, ancho) {
  const rotulos = (anclas ?? []).filter(ancla => ancla.nombre).map(a => ({ ...a, nombre: cifrado(a.nombre) }))
  return rotulos.length ? `<div class="letra">${versosConPosicion(letra).map(verso => versoAnclado(verso, rotulos, ancho)).join('')}</div>` : `<p class="letra pre">${texto(letra)}</p>`
}

function cabeEnColumna(bloque) {
  const margen = (bloque.anclas ?? []).reduce((max, a) => Math.max(max, Math.min(cifrado(a.nombre)?.length ?? 0, 24)), 0)
  return bloque.letra.split('\n').every(linea => linea.length + margen <= 54)
}

function letraTema({ tema, bloques }, orientacion) {
  const letra = (tema.letra ?? '').replace(/\r\n?/g, '\n').trim()
  const estrofas = separarParrafos(letra)
  const bloquesConLetra = bloques.filter(b => b.letra || b.anclas?.length)
  const bloquesConTexto = bloquesConLetra.filter(b => b.letra)
  const coincide = bloquesConTexto.length === estrofas.length && bloquesConTexto.every((b, i) => b.letra === estrofas[i])
  // Sólo trasladar las anclas cuando se trata del mismo texto, en el mismo orden.
  const partes = !letra || coincide ? bloquesConLetra : estrofas.map(letra => ({ letra }))
  const dosColumnas = orientacion === 'apaisado' && partes.length > 1 && partes.every(cabeEnColumna)
  const ancho = dosColumnas ? 56 : orientacion === 'apaisado' ? 116 : 80
  return `<div class="${dosColumnas ? 'columnas' : ''}">${partes.map(b => `<div class="estrofa">${letraAnclada(b.letra, b.anclas, ancho)}</div>`).join('')}</div>`
}

export function imprimirTema(contenido, seleccion, orientacion = 'vertical', vistasDiapasones, preferencias) {
  const { tema, bloques, escalas, arpegios = [] } = contenido
  const disponibles = seccionesDisponiblesPDF(contenido)
  const dosColumnas = orientacion === 'apaisado' && bloques.length > 1 && bloques.every(cabeEnColumna)
  const ancho = dosColumnas ? 56 : orientacion === 'apaisado' ? 116 : 80
  const secciones = {
    letra: () => letraTema(contenido, orientacion),
    estructura: () => `<div class="${dosColumnas ? 'columnas' : ''}">${bloques.map((bloque, i) => `<article class="bloque"><h3><span>${i + 1}. ${texto(nombreBloque(bloque))}</span><span class="repite">×${bloque.repeticiones}</span></h3>${bloque.letra || bloque.anclas?.length ? letraAnclada(bloque.letra, bloque.anclas, ancho - 3) : ''}${bloque.nota ? `<p class="dato pre indicacion">${texto(bloque.nota)}</p>` : ''}</article>`).join('')}</div>`,
    escala: () => escalas.map(escala => diagramaEscala(escala, vistaElemento(vistasDiapasones, escala))).join(''),
    percusion: () => `<p class="pre">${texto(tema.percusion)}</p>`,
    acordes: () => arpegios.map(arpegio => diagramaArpegio(arpegio, vistaElemento(vistasDiapasones, arpegio), preferencias)).join('') +
      diagramasTema(contenido, orientacion, vistasDiapasones),
  }
  const cuerpo = SECCIONES_PDF.filter(([clave]) => disponibles[clave] && seleccion.includes(clave))
    .map(([clave, nombre]) => `<section><h2>${tr(nombre)}</h2>${secciones[clave]()}</section>`).join('')
  if (!cuerpo) throw new Error(tr('Seleccioná al menos una sección con contenido.'))
  return documento(tema.nombre, [tema.artista], cuerpo, orientacion, 'tema')
}
