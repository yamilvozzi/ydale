import { representacionInicial } from './instrumentos/representacion.js'
import { digitaciones, trompeta } from './instrumentos/trompeta.js'

// Preferencias de este navegador. El espacio incluye proyecto de Supabase y UUID.
export function leerActivo(espacio, perfil) {
  try {
    const { principal, activo } = JSON.parse(localStorage.getItem(espacio + ':activo:v1')) ?? {}
    if (principal === perfil.principal && perfil.secundarios.includes(activo)) return activo
  } catch { /* Perfil sin copia local o almacenamiento bloqueado. */ }
  return perfil.principal
}

export function guardarActivo(espacio, principal, activo) {
  try { localStorage.setItem(espacio + ':activo:v1', JSON.stringify({ principal, activo })) }
  catch { /* La selección sigue en memoria. */ }
}

const clave = (espacio, documento) => espacio + ':vistas:v1:' + documento
const lista = (valores, permitidos) => Array.isArray(valores)
  ? permitidos.filter(n => valores.includes(n)) : []

function normalizarVista(v) {
  const vista = {}
  const adaptador = representacionInicial(null, { instrumento: v.instrumento })
  const patrones = adaptador?.formas?.map(f => f.numero) ?? []
  vista.instrumento = v.instrumento
  if (['#', 'b'].includes(v.preferenciaEnarmonica)) vista.preferenciaEnarmonica = v.preferenciaEnarmonica
  if (v.referenciaActiva === true) vista.referenciaActiva = true
  if (v.patrones) vista.patrones = lista(v.patrones, patrones)
  if (Array.isArray(v.resaltado?.acordes)) {
    const acordes = v.resaltado.acordes.filter(a => typeof a?.id === 'string' &&
      typeof a.nombre === 'string' && typeof a.tonica === 'string' && /^[A-G][#b]?$/.test(a.tonica))
    vista.resaltado = { acordes, seleccionado: acordes.find(a => a.id === v.resaltado.seleccionado)?.id ?? null }
  }
  const g = v.grafico
  if (typeof g?.claveVista === 'string') {
    vista.grafico = {
      claveVista: g.claveVista, modo: g.modo === 'Grados' ? 'Grados' : 'Notas',
      gradosDestacados: lista(g.gradosDestacados, [3, 5, 7]),
      patronesDestacados: lista(g.patronesDestacados, patrones),
    }
    if (v.instrumento === trompeta.id) {
      vista.grafico.escrita = g.escrita === true
      if (Number.isInteger(g.inicio) && digitaciones(g.inicio).length) vista.grafico.inicio = g.inicio
      vista.grafico.alternativas = Object.fromEntries(Object.entries(g.alternativas ?? {})
        .filter(([midi, valor]) => Number.isInteger(valor) && digitaciones(+midi)[valor]))
    }
  }
  return vista
}

export function leerVistas(espacio, documento) {
  const vistas = new Map()
  try {
    const filas = JSON.parse(localStorage.getItem(clave(espacio, documento)))
    if (Array.isArray(filas)) for (const fila of filas) {
      if (Array.isArray(fila) && typeof fila[0] === 'string' && typeof fila[1]?.instrumento === 'string') {
        vistas.set(fila[0], normalizarVista(fila[1]))
      }
    }
  } catch { /* Una vista dañada no impide abrir el documento. */ }
  return vistas
}

export function guardarVistas(espacio, documento, vistas) {
  try {
    const destino = clave(espacio, documento)
    if (vistas.size) localStorage.setItem(destino, JSON.stringify([...vistas]))
    else localStorage.removeItem(destino)
  } catch { /* Sin cuota local se mantiene el mapa en memoria. */ }
}

export function vistaElemento(vistas, datos) {
  if (!datos?.id) return undefined
  const vista = vistas?.get(datos.id)
  if (vista?.instrumento && vista.instrumento !== (datos.contexto?.instrumento ?? 'guitarra')) return undefined
  return vista
}
