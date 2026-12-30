import { idiomaValido } from '../i18n/index.js'

// Solo se registran instrumentos y afinaciones compatibles con los diagramas actuales.
export const instrumentos = {
  guitarra: { nombre: 'Guitarra', afinaciones: { estandar: ['E', 'A', 'D', 'G', 'B', 'E'] } },
}
const texto = valor => typeof valor === 'string' ? valor.trim() : ''

export function leerPerfil(usuario) {
  const datos = usuario?.user_metadata?.perfilMusical
  const principal = Object.hasOwn(instrumentos, datos?.principal) ? datos.principal : 'guitarra'
  const seleccion = Array.isArray(datos?.secundarios) ? datos.secundarios : []
  const secundarios = Object.keys(instrumentos).filter(id => id !== principal && seleccion.includes(id))
  const afinaciones = {}
  for (const [id, instrumento] of Object.entries(instrumentos)) {
    const valor = datos?.afinaciones?.[id]
    afinaciones[id] = Object.hasOwn(instrumento.afinaciones, valor) ? valor : 'estandar'
  }
  return {
    nombre: texto(datos?.nombre), proyecto: texto(datos?.proyecto),
    idioma: idiomaValido(datos?.idioma), notacion: datos?.notacion === 'latina' ? 'latina' : 'americana',
    principal, secundarios, afinaciones,
  }
}
