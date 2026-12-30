import { FORMULAS_ACORDES } from './formulas.js'
import { claseDeNota, notaDeGrado, transponerNota } from './notas.js'

export function componerAcorde(raiz, calidad, bajo = null) {
  if (!Object.hasOwn(FORMULAS_ACORDES, calidad)) return null
  const notas = FORMULAS_ACORDES[calidad].grados.map(([semitonos, pasos]) =>
    notaDeGrado(raiz, pasos + 1, semitonos))
  const claseBajo = claseDeNota(bajo ?? raiz)
  const indice = notas.findIndex(nota => nota.clase === claseBajo)
  // Un bajo ajeno a la fórmula no constituye una inversión.
  return { raiz, calidad, bajo, notas, inversion: indice < 0 ? null : indice }
}

export function componerArpegio(raiz, calidad) {
  return componerAcorde(raiz, calidad)?.notas ?? []
}

export function transponerAcorde({ raiz, calidad, bajo }, semitonos) {
  return componerAcorde(transponerNota(raiz, semitonos), calidad, bajo && transponerNota(bajo, semitonos))
}
