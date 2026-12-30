import { useCuenta } from '../context/cuenta'
import { contextoInicial } from '../lib/instrumentos/registro'

export function useInstrumentoNuevo() {
  const { perfil, activo } = useCuenta()
  return instrumento => contextoInicial(perfil, { instrumento: instrumento ?? activo })
}
