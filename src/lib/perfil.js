import { idiomaValido } from '../i18n/index.js'

import { instrumentos } from './instrumentos/registro.js'
export { instrumentos }

const texto = valor => typeof valor === 'string' ? valor.trim() : ''

export function leerPerfil(usuario) {
  const datos = usuario?.user_metadata?.perfilMusical
  const principal = Object.hasOwn(instrumentos, datos?.principal) ? datos.principal : 'guitarra'
  const seleccion = Array.isArray(datos?.secundarios) ? datos.secundarios : []
  const secundarios = Object.keys(instrumentos).filter(id => id !== principal && seleccion.includes(id))
  const afinaciones = {}
  for (const [id, instrumento] of Object.entries(instrumentos)) {
    const valor = datos?.afinaciones?.[id]
    afinaciones[id] = Object.hasOwn(instrumento.afinaciones, valor) ? valor : instrumento.afinacionInicial
  }
  return {
    nombre: texto(datos?.nombre), proyecto: texto(datos?.proyecto),
    apariencia: datos?.apariencia === 'claro' ? 'claro' : 'oscuro',
    idioma: idiomaValido(datos?.idioma), notacion: datos?.notacion === 'latina' ? 'latina' : 'americana',
    principal, secundarios, afinaciones,
  }
}
