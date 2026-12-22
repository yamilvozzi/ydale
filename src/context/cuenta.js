import { createContext, useContext } from 'react'

export const CuentaContext = createContext(null)
export const useCuenta = () => useContext(CuentaContext)
