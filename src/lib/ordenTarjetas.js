import { tr } from '../i18n/index.js'
/** Reordena un grupo de la pizarra, conservando los lugares de los demás. */
export function reordenarGrupo(elementos, tipo, ordenados) {
  const tipos = Array.isArray(tipo) ? tipo : [tipo]
  const pertenece = elemento => tipos.includes(elemento.tipo)
  const originales = elementos.filter(pertenece)
  const porId = new Map(originales.map((elemento) => [elemento.datos.id, elemento]))
  if (ordenados.length !== originales.length || new Set(ordenados.map(({ id }) => id)).size !== originales.length ||
      ordenados.some(({ id }) => !porId.has(id))) throw new Error(tr('Orden inválido'))
  let indice = 0
  return elementos.map(elemento => pertenece(elemento) ? porId.get(ordenados[indice++].id) : elemento)
}

/** Un único upsert guarda todas las posiciones en una transacción de Postgres. */
export async function guardarOrdenEscalas(cliente, temaId, escalas) {
  const incluirContexto = escalas.some(e => e.contexto)
  const filas = escalas.map(({ id, tonica, tipo, contexto }, orden) => ({ id, tema_id: temaId, tonica, tipo, orden, ...(incluirContexto ? { contexto: contexto ?? null } : {}) }))
  const { data, error } = await cliente.from('escalas').upsert(filas, { onConflict: 'id' }).select('id')
  if (error) throw error
  if (data?.length !== filas.length || filas.some(({ id }) => !data.some((fila) => fila.id === id))) {
    throw new Error(tr('No se pudo confirmar el orden de las escalas'))
  }
  return escalas.map((escala, orden) => ({ ...escala, orden }))
}
