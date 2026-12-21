import { useState } from 'react'

export function useVistasDiapasones() {
  const [vistas, setVistas] = useState(() => new Map())

  function actualizarVista(id, cambios) {
    setVistas(actual => new Map(actual).set(id, { ...actual.get(id), ...cambios }))
  }

  function limpiarVista(id) {
    setVistas(actual => {
      if (!actual.has(id)) return actual
      const copia = new Map(actual)
      copia.delete(id)
      return copia
    })
  }

  return { vistas, setVistas, actualizarVista, limpiarVista }
}
