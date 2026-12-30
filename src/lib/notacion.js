const latinas = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }
const letras = Object.fromEntries(Object.entries(latinas).map(([k, v]) => [v.toLowerCase(), k]))
let latina = false
export function elegirNotacion(valor) {
  latina = valor === 'latina'
}

// Solo para campos musicales. Respetar sufijos e inversiones y evitar nombres libres.
const simbolo = /^(sol|do|re|mi|fa|la|si|[a-g])([#b♯♭]*)(?:((?:maj|min|dim|aug|sus|add|omit|no|alt|m|Δ|ø|°|º|[-+(),#b♯♭0-9])*))(?:\/(sol|do|re|mi|fa|la|si|[a-g])([#b♯♭]*))?$/iu
const letra = raiz => letras[raiz.toLowerCase()] ?? raiz.toUpperCase()

function convertir(nombre, usarLatina) {
  if (typeof nombre !== 'string') return nombre
  const partes = nombre.match(simbolo)
  if (!partes) return nombre
  const [, raiz, alteracion, calidad, bajo, alteracionBajo] = partes
  const nota = valor => usarLatina ? latinas[letra(valor)] : letra(valor)
  return nota(raiz) + alteracion + calidad + (bajo ? '/' + nota(bajo) + alteracionBajo : '')
}

export const entradaMusical = nombre => convertir(nombre, false)
export const representar = (nombre, sistema) => convertir(nombre, sistema === 'latina')
export const cifrado = nombre => convertir(nombre, latina)
