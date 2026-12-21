import { claseDeNota } from './circuloQuintas.js'

const PAREJAS = [
  ['C#', 'Db'], ['D#', 'Eb'], ['F#', 'Gb'], ['G#', 'Ab'], ['A#', 'Bb'],
]

export function tonicaEnarmonica(tonica) {
  const pareja = PAREJAS.find(notas => notas.includes(tonica))
  return pareja?.find(nota => nota !== tonica)
}

/** Aplica una preferencia de vista sin cambiar los datos musicales guardados. */
export function datosConGrafia(datos, preferenciaEnarmonica) {
  if (!preferenciaEnarmonica) return datos
  const tonica = tonicaEnarmonica(datos.tonica)
  if (!tonica?.endsWith(preferenciaEnarmonica)) return datos
  const referencia = datos.escalaReferencia
  const comparteTonica = referencia && claseDeNota(referencia.tonica) === claseDeNota(datos.tonica)
  return {
    ...datos,
    tonica,
    ...(comparteTonica ? { escalaReferencia: { ...referencia, tonica } } : {}),
  }
}
