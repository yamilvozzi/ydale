import { useCallback, useEffect, useState } from 'react'
import { useCuenta } from '../context/cuenta'

export function useTemas() {
  const { cliente: supabase } = useCuenta()
  const [temas, setTemas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const recargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    const { data, error } = await supabase
      .from('temas')
      .select('id, nombre, artista')
      .order('nombre', { ascending: true })

    if (error) setError(error)
    else setTemas(data)
    setCargando(false)
  }, [supabase])

  useEffect(() => {
    recargar()
  }, [recargar])

  return { temas, cargando, error, recargar }
}
