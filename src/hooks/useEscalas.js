import { tr } from '../i18n/index.js'
import { useCallback, useEffect, useState } from 'react'
import { normalizarEscala } from '../lib/escalas'
import { useCuenta } from '../context/cuenta'
import { guardarOrdenEscalas } from '../lib/ordenTarjetas'

export function useEscalas(temaId) {
  const { cliente: supabase } = useCuenta()
  const [escalas, setEscalas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const recargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    const { data, error: errorCarga } = await supabase
      .from('escalas')
      .select('id, tonica, tipo, orden, contexto')
      .eq('tema_id', temaId)
      .order('orden', { ascending: true })
      .order('created_at', { ascending: true })

    if (errorCarga) {
      setError(errorCarga)
    } else {
      setEscalas((data ?? []).map(normalizarEscala))
    }
    setCargando(false)
  }, [supabase, temaId])

  useEffect(() => {
    recargar()
  }, [recargar])

  async function guardarEscala(escala) {
    setGuardando(true)
    const datos = normalizarEscala(escala)
    const campos = { tonica: datos.tonica, tipo: datos.tipo }
    const tabla = supabase.from('escalas')
    const siguienteOrden = escalas.reduce((mayor, actual) => Math.max(mayor, actual.orden), -1) + 1
    try {
      const consulta = datos.id ? tabla.update(campos).eq('id', datos.id).eq('tema_id', temaId) :
        tabla.insert({ ...campos, contexto: datos.contexto, tema_id: temaId, orden: siguienteOrden })
      const { data, error: errorGuardado } = await consulta.select('id, tonica, tipo, orden, contexto').single()
      if (errorGuardado || !data?.id || (datos.id && data.id !== datos.id)) throw new Error(tr('Guardado sin confirmar'))
      const guardada = normalizarEscala(data)
      setEscalas(actual => datos.id ? actual.map(escala => escala.id === datos.id ? guardada : escala) : [...actual, guardada])
      return guardada
    } catch {
      alert(tr('No se pudo guardar la escala. Revisá la conexión e intentá de nuevo.'))
      return false
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarEscala(escala) {
    setGuardando(true)
    try {
      const { data, error: errorEliminacion } = await supabase
        .from('escalas')
        .delete()
        .eq('id', escala.id)
        .eq('tema_id', temaId)
        .select('id')
        .single()

      if (errorEliminacion || data?.id !== escala.id) return false

      setEscalas(actual => actual.filter(item => item.id !== escala.id))
      return true
    } finally {
      setGuardando(false)
    }
  }

  async function reordenarEscalas(ordenadas) {
    if (guardando || cargando) return false
    setGuardando(true)
    try {
      setEscalas(await guardarOrdenEscalas(supabase, temaId, ordenadas))
      return true
    } finally {
      setGuardando(false)
    }
  }

  return { escalas, cargando, guardando, error, guardarEscala, eliminarEscala, reordenarEscalas }
}

