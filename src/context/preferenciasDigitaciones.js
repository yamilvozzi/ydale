import { createContext, useContext } from 'react'

export const PreferenciasDigitacionesContext = createContext({ preferencias: new Map() })

export function usePreferenciasDigitaciones() {
  return useContext(PreferenciasDigitacionesContext)
}
