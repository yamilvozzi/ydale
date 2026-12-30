import { claseDeNota, tonicaEnarmonica } from './teoria/notas.js'
export { tonicaEnarmonica }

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
