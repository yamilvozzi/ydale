import { claseDeNota } from './circuloQuintas.js'
import { NOTAS } from './escalas.js'
import { FORMULAS_ACORDES } from './formulasAcordes.js'
import { interpretarAcorde, MIDI_AL_AIRE } from './generadorAcordes.js'

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
const CALIDADES = ['', 'm', 'dim', 'maj7', '7', 'm7', 'm7b5']
const distancia = (desde, hasta) => (hasta - desde + 12) % 12

// Los siete modos comparten el mismo procedimiento: apilar terceras
// diatónicas y reconocer la calidad por los semitonos desde cada raíz.
export function armonizar(marcadores, septimas = false) {
  const escala = [...marcadores.values()]
  if (escala.length !== 7) return []
  return escala.map(({ nota }, i) => {
    const notas = Array.from({ length: septimas ? 4 : 3 }, (_, j) => escala[(i + 2 * j) % 7].nota)
    const intervalos = notas.map(n => distancia(claseDeNota(nota), claseDeNota(n)))
    const calidad = CALIDADES.find(sufijo => {
      const formula = FORMULAS_ACORDES[sufijo].grados
      return formula.length === notas.length && formula.every(([semitonos], j) => semitonos === intervalos[j])
    })
    const romano = intervalos[1] === 3 ? ROMANOS[i].toLowerCase() : ROMANOS[i]
    const grado = romano + (intervalos[2] === 6 ? septimas ? 'ø' : '°' : '')
    // El buscador admite raíces con una alteración. Conservamos la escritura
    // diatónica en el diapasón aunque se genere la posición en su equivalente.
    const raiz = nota.length > 2 ? NOTAS[claseDeNota(nota)] : nota
    return { grado, nombre: nota + calidad, cifrado: raiz + calidad, notas }
  })
}

// Se parte de cada grado en la sexta cuerda y se avanza sin saltar ni
// repetir alturas. La afinación resuelve el cambio de tercera entre G y B.
export function patronesEscala(marcadores) {
  const escala = [...marcadores.values()]
  if (![5, 7].includes(escala.length)) return []
  const cantidad = escala.length === 5 ? 2 : 3
  return escala.map(({ nota, intervalo }) => {
    let midi = MIDI_AL_AIRE[5] + distancia(MIDI_AL_AIRE[5] % 12, claseDeNota(nota))
    const posiciones = []
    for (let cuerda = 5; cuerda >= 0; cuerda--) {
      for (let i = 0; i < cantidad; i++) {
        while (!marcadores.has(NOTAS[midi % 12])) midi++
        posiciones.push({ cuerda, traste: midi - MIDI_AL_AIRE[cuerda], midi })
        midi++
      }
    }
    // Algunas cajas necesitarían un traste negativo cerca de la cejuela.
    if (posiciones.some(p => p.traste < 0)) {
      for (const p of posiciones) { p.traste += 12; p.midi += 12 }
    }
    const trastes = posiciones.map(p => p.traste)
    return { nota, intervalo, posiciones, inicio: Math.min(...trastes), fin: Math.max(...trastes) }
  })
}

export function analizarSeleccion(marcadores, grado, nombre, patron) {
  const acorde = grado ? null : interpretarAcorde(nombre)
  const voces = acorde ? [...acorde.notas] : []
  if (acorde?.bajo) {
    const bajo = acorde.bajo.clase
    if (!voces.some(n => n.clase === bajo)) voces.push(acorde.bajo)
    voces.sort((a, b) => distancia(bajo, a.clase) - distancia(bajo, b.clase))
  }
  const notas = grado?.notas ?? (acorde ? voces.map(n => n.nombre) : [...marcadores.values()].map(m => m.nota))
  const clases = notas.map(claseDeNota)
  const fuera = notas.filter((_, i) => !marcadores.has(NOTAS[clases[i]]))
  const dentro = clases.filter(clase => marcadores.has(NOTAS[clase]))
  // Sin posición se escucha una octava desde la raíz o el bajo. Con posición
  // se recorre exactamente el dibujo visible, de la sexta a la primera.
  const melodía = patron
    ? patron.posiciones.filter(p => dentro.includes(p.midi % 12)).map(p => p.midi)
    : dentro.map(clase => 48 + clases[0] + distancia(clases[0], clase)).sort((a, b) => a - b)
  if (!patron && melodía.length && dentro.includes(clases[0])) melodía.push(melodía[0] + 12)
  return { notas, fuera, melodía, cifrado: grado?.cifrado ?? acorde?.nombre }
}
