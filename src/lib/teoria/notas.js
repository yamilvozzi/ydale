// Identificadores internos de altura. La presentación elige el cifrado y los símbolos.
export const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const ENARMONICAS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const LETRAS = 'CDEFGAB'
const NATURALES = [0, 2, 4, 5, 7, 9, 11]
const modulo = (n, base) => ((n % base) + base) % base

// Alternativa simple entre teclas alteradas para los selectores actuales.
export function tonicaEnarmonica(tonica) {
  if (!/^[A-G][b#]$/.test(tonica)) return undefined
  const clase = claseDeNota(tonica)
  if (!NOTAS[clase].endsWith('#')) return undefined
  if (tonica.endsWith('b')) return NOTAS[clase]
  return NOTAS[clase + 1] + 'b'
}

export function alteracion(nota) {
  let valor = 0
  for (const signo of nota.slice(1)) valor += signo === '#' ? 1 : -1
  return valor
}

function distanciaDesdeDo(nota) {
  return NATURALES[LETRAS.indexOf(nota[0])] + alteracion(nota)
}

export function claseDeNota(nota) {
  return modulo(distanciaDesdeDo(nota), 12)
}

export function transponerNota(nota, semitonos) {
  const nombres = nota.includes('#') ? NOTAS : ENARMONICAS
  return nombres[modulo(claseDeNota(nota) + semitonos, 12)]
}

// Pasos de letra desde la raíz. Una tercera equivale a dos pasos diatónicos.
function distanciaNatural(pasos) {
  return NATURALES[modulo(pasos, 7)] + 12 * Math.floor(pasos / 7)
}

export function alteracionIntervalo(grado, semitonos) {
  return semitonos - distanciaNatural(grado - 1)
}

// La octava pertenece a la letra escrita, incluso para B# y Cb.
export function alturaAbsoluta({ nota, octava }) {
  return (octava + 1) * 12 + distanciaDesdeDo(nota)
}

export function transponerAltura({ nota, octava }, { pasos, semitonos }) {
  const destino = LETRAS.indexOf(nota[0]) + pasos
  const diferencia = distanciaDesdeDo(nota) + semitonos - distanciaNatural(destino)
  const signos = diferencia < 0 ? 'b'.repeat(-diferencia) : '#'.repeat(diferencia)
  return { nota: LETRAS[modulo(destino, 7)] + signos, octava: octava + Math.floor(destino / 7) }
}

export function notaDeGrado(raiz, grado, semitonos) {
  const { nota } = transponerAltura({ nota: raiz, octava: 0 }, { pasos: grado - 1, semitonos })
  return { nombre: nota, clase: claseDeNota(nota), grado, semitonos }
}
