export const RUTA_CALLBACK = '/auth/callback'

export function rutaDespuesDeAcceso(valor) {
  if (typeof valor !== 'string') return '/'
  const ruta = valor.split(/[?#]/u, 1)[0]
  if (/^\/(?:repertorio|pizarra|setlists(?:\/[\w-]+)?|tema\/[\w-]+(?:\/(?:letra|estructura|escala|percusion|notas))?)?$/u.test(ruta)) {
    return valor
  }
  return '/'
}
