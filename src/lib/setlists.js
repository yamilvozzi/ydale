import { region, tr } from '../i18n/index.js'
export function fechaSetlist(fecha) {
  return new Intl.DateTimeFormat(region(), {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(fecha + 'T12:00:00Z'))
}

export function mensajeErrorSetlists(error) {
  if (error?.code === '40001') return tr('Este setlist cambió en otra sesión. Recargalo antes de seguir editando.')
  if (['42P01', '42883', 'PGRST200', 'PGRST202', 'PGRST205'].includes(error?.code)) {
    return tr('Falta instalar Setlists en la base de datos. Ejecutá el SQL indicado en docs/setlists.md.')
  }
  if (error?.code === '23503') return tr('Un tema ya no está en el repertorio. Recargá el setlist para actualizarlo.')
  return tr('No se pudo completar la operación. Revisá la conexión y volvé a intentar.')
}

function comprobar(data, error) {
  if (error) throw error
  if (!data) throw new Error(tr('La base de datos no confirmó la operación.'))
  return data
}

// Único punto de escritura: RPC transaccional. Jamás escribe en temas.
export function repositorioSetlists(cliente) {
  return {
    async listar() {
      const { data, error } = await cliente.from('setlists')
        .select('id, title, date, place, revision, created_at, setlist_songs(count)')
        .order('date', { ascending: false }).order('created_at', { ascending: false }).order('id')
      return comprobar(data, error)
    },
    async leer(id) {
      const { data, error } = await cliente.rpc('ydale_get_setlist', { p_id: id })
      if (error) throw error
      return data
    },
    async guardar(setlist, items = setlist.items) {
      const { data, error } = await cliente.rpc('ydale_save_setlist', {
        p_id: setlist.id,
        p_revision: setlist.revision ?? null,
        p_title: setlist.title.trim(),
        p_date: setlist.date,
        p_place: setlist.place?.trim() || null,
        p_items: items.map(({ id, song_id }) => ({ id, song_id })),
      })
      const guardado = comprobar(data, error)
      if (guardado.id !== setlist.id || !Number.isInteger(guardado.revision)) throw new Error(tr('Respuesta de guardado inválida.'))
      return { ...guardado, items }
    },
    async duplicar(id, evento) {
      // Una sola lectura obtiene metadatos y referencias en la misma instantánea.
      const original = await this.leer(id)
      if (!original) throw new Error(tr('No se encontró el setlist original.'))
      return this.guardar({ ...evento, id: crypto.randomUUID(), revision: null },
        original.items.map(({ song_id }) => ({ id: crypto.randomUUID(), song_id })))
    },
    async editarDatos(setlist, evento) {
      // Releer las referencias evita guardar una tarjeta parcial como si fuera
      // un setlist vacío. La revisión protege también la edición de otro usuario.
      const actual = await this.leer(setlist.id)
      if (!actual || actual.revision !== setlist.revision) {
        throw Object.assign(new Error(tr('El setlist cambió; recargar antes de editar.')), { code: '40001' })
      }
      return this.guardar({ ...actual, title: evento.title, date: evento.date, place: evento.place }, actual.items)
    },
    async eliminar(setlist) {
      const { data, error } = await cliente.rpc('ydale_delete_setlist', { p_id: setlist.id, p_revision: setlist.revision })
      if (comprobar(data, error) !== setlist.id) throw new Error(tr('No se confirmó la eliminación.'))
    },
  }
}
