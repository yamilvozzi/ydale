import { tr } from '../i18n/index.js'
import DialogoPizarra, { botonPizarra, botonPrincipalPizarra } from './DialogoPizarra'
import { useState } from 'react'
import { useCuenta } from '../context/cuenta'

// Se usa tanto para crear un tema nuevo como para editar uno existente:
// si viene `temaEditando`, precarga los campos y hace UPDATE en vez de INSERT.
export default function NuevoTemaModal({ onCerrar, onGuardado, temaEditando = null }) {
  const { cliente: supabase } = useCuenta()
  const esEdicion = Boolean(temaEditando)
  const [nombre, setNombre] = useState(temaEditando?.nombre ?? '')
  const [artista, setArtista] = useState(temaEditando?.artista ?? '')
  const [guardando, setGuardando] = useState(false)

  async function guardar(e) {
    e.preventDefault()
    if (guardando || !nombre.trim()) return

    setGuardando(true)

    if (esEdicion) {
      const { error } = await supabase
        .from('temas')
        .update({ nombre: nombre.trim(), artista: artista.trim() || null })
        .eq('id', temaEditando.id)
      setGuardando(false)

      if (error) {
        alert(tr('No se pudieron guardar los cambios. Probá de nuevo.'))
        return
      }

      onGuardado()
      return
    }

    const { data, error } = await supabase
      .from('temas')
      .insert({ nombre: nombre.trim(), artista: artista.trim() || null })
      .select('id')
      .single()
    setGuardando(false)

    if (error) {
      alert(tr('No se pudo crear el tema. Probá de nuevo.'))
      return
    }

    onGuardado(data.id)
  }

  return (
    <DialogoPizarra titulo={esEdicion ? tr('Editar tema') : tr('Nuevo tema')} onCerrar={onCerrar} ocupado={guardando}>
      <form onSubmit={guardar} className="grid gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-butter-muted uppercase tracking-wide">{tr('Tema')}</span>
          <input
            data-foco-inicial
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={guardando}
            className="campo-control placeholder:text-butter-muted"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-butter-muted uppercase tracking-wide">{tr('Artista (opcional)')}</span>
          <input
            value={artista}
            onChange={(e) => setArtista(e.target.value)}
            placeholder={tr('Ej.: Y daaaale!')}
            disabled={guardando}
            className="campo-control placeholder:text-butter-muted"
          />
        </label>

        <div className="flex gap-2 justify-end mt-2">
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className={botonPizarra}
          >
            {tr('Cancelar')}
          </button>
          <button
            type="submit"
            disabled={guardando || !nombre.trim()}
            className={botonPrincipalPizarra}
          >
            {esEdicion ? tr('Guardar') : tr('Crear')}
          </button>
        </div>
      </form>
    </DialogoPizarra>
  )
}
