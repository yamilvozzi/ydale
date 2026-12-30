import { tr } from '../i18n/index.js'
/** Confirma una fila devuelta: RLS o un ID inexistente no deben simular éxito. */
export async function actualizarTema(cliente, temaId, campos, actualizadoEn) {
  let consulta = cliente.from('temas').update(campos).eq('id', temaId)
  if (actualizadoEn) consulta = consulta.eq('updated_at', actualizadoEn)
  const { data, error } = await consulta.select('id').single()
  if (error) throw error
  if (!data || String(data.id) !== String(temaId)) throw new Error(tr('No se pudo confirmar el guardado del tema.'))
}
