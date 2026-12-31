import { esBajo, esTrompeta } from './instrumentos/registro.js'
import { cifrado, entradaMusical } from './notacion.js'
import { tr } from '../i18n/index.js'
import { transponerNota as transportar } from './teoria/notas.js'
import { transponerAcorde } from './teoria/acordes.js'
import { analizarCifrado, nombreCifrado } from './analisisAcordes.js'
import { representacionDe } from './instrumentos/representacion.js'

export function transponerNota(nota, semitonos) {
  return transportar(entradaMusical(nota).replaceAll('♯', '#').replaceAll('♭', 'b'), semitonos)
}

export function transponerNombreAcorde(nombre, semitonos) {
  const acorde = analizarCifrado(nombre)
  if (acorde) return nombreCifrado(transponerAcorde(acorde, semitonos))
  // El editor admite sufijos libres (sus, M7, °, anotaciones). Se conservan
  // literalmente; los títulos que no empiezan con un cifrado quedan intactos.
  return nombre.replace(/^(\s*)([A-G][#b♯♭]?)(?=$|[\s\d(°+−-]|maj|min|m|M|sus|add|dim|aug|ø|Δ)([^/]*)(?:\/([A-G][#b♯♭]?))?$/,
    (_texto, espacio, raiz, calidad, bajo) => espacio + transponerNota(raiz, semitonos) + calidad +
      (bajo ? `/${transponerNota(bajo, semitonos)}` : ''))
}

export function transponerDiagrama(acorde, semitonos) {
  if (esTrompeta(acorde)) return { ...acorde, nombre: transponerNombreAcorde(acorde.nombre, semitonos) }
  const trasladado = representacionDe(acorde).trasladarVoces(acorde, semitonos)
  if (!trasladado && esBajo(acorde)) throw new Error(tr('El bajo admite trastes del 1 al 20.'))
  if (!trasladado) throw new Error(tr('Definí los números de los trastes de {{v0}} antes de transponer.', { v0: cifrado(acorde.nombre) || tr('el acorde sin nombre') }))
  return { ...trasladado, nombre: transponerNombreAcorde(acorde.nombre, semitonos) }
}
