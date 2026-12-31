import { claveAcordeTrompeta } from '../lib/vistaTrompeta'
import { esTrompeta } from '../lib/instrumentos/registro'
import { useContext, useLayoutEffect, useState } from 'react'
import { useCuenta } from '../context/cuenta'
import { ContextoVistasDiapasones } from '../context/vistasDiapasones'
import { guardarVistas, leerVistas, vistaElemento } from '../lib/espacioTrabajo'

export function useVistasDiapasones(documento) {
  const { espacio } = useCuenta()
  const recuperar = () => ({ documento, vistas: leerVistas(espacio, documento) })
  const [estado, guardar] = useState(recuperar)
  if (estado.documento !== documento) guardar(recuperar())

  // Sólo las acciones explícitas escriben. Montar o recuperar una sesión no guarda valores iniciales.
  useLayoutEffect(() => {
    if (estado.modificado) guardarVistas(espacio, estado.documento, estado.vistas)
  }, [espacio, estado])

  function setVistas(cambio, destino = documento) {
    guardar(actual => ({
      documento: destino, modificado: true,
      vistas: typeof cambio === 'function' ? cambio(actual.vistas) : cambio,
    }))
  }

  function actualizarVista(id, cambios) {
    setVistas(actual => new Map(actual).set(id, { ...actual.get(id), ...cambios }))
  }

  function limpiarVista(id) {
    setVistas(actual => {
      const copia = new Map(actual)
      copia.delete(id)
      return copia
    })
  }

  function confirmarVista(datos, anterior, grafico) {
    const distinto = anterior?.id && (anterior.tonica !== datos.tonica ||
      anterior.tipo !== datos.tipo || anterior.calidad !== datos.calidad)
    if (distinto) limpiarVista(datos.id)
    const clave = esTrompeta(datos) && typeof datos.nombre === 'string'
      ? claveAcordeTrompeta(datos) : datos.tonica + ':' + (datos.tipo ?? datos.calidad)
    if (grafico?.claveVista === clave) {
      actualizarVista(datos.id, { instrumento: datos.contexto?.instrumento ?? 'guitarra', grafico })
    }
  }

  return { vistas: estado.vistas, setVistas, actualizarVista, limpiarVista, confirmarVista }
}

// La vista previa es un borrador. Cancelar no afecta la tarjeta ni el PDF.
export function useVistaEditor(datos) {
  const contexto = useContext(ContextoVistasDiapasones)
  const [grafico, cambiar] = useState(() => vistaElemento(contexto?.vistas, datos)?.grafico)
  return { vistaGrafico: grafico, onVistaGrafico: cambiar }
}
