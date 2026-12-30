import { conContexto } from './instrumentos/registro.js'
import { tr } from '../i18n/index.js'
import { normalizarEscala } from './escalas.js'
import { normalizarAcorde } from './notasConAcordes.js'
import { normalizarArpegio } from './arpegios.js'
import { transponerNota, transponerDiagrama, transponerNombreAcorde } from './transposicion.js'
import { conSeccionesBloque, normalizarBloque, seccionesBloque } from './bloquesPizarra.js'

export const CLAVE_PIZARRA = 'ydaaaale_pizarra_v1'
export const TIPOS_DIAPASON_PIZARRA = ['escala', 'arpegio']
const tiposPizarra = new Set([...TIPOS_DIAPASON_PIZARRA, 'acorde', 'bloque'])
export const pizarraVacia = () => ({ version: 1, elementos: [] })
export const desplazamientoPizarra = pizarra => pizarra.desplazamiento ?? 0

function transponerElemento({ tipo, datos }, semitonos) {
  if (TIPOS_DIAPASON_PIZARRA.includes(tipo)) {
    const referencia = tipo === 'arpegio' && datos.escalaReferencia
    return {
      ...datos,
      tonica: transponerNota(datos.tonica, semitonos),
      ...(referencia ? { escalaReferencia: { ...referencia, tonica: transponerNota(referencia.tonica, semitonos) } } : {}),
    }
  }
  if (tipo === 'bloque') return conSeccionesBloque(datos, seccionesBloque(datos).map(acordes =>
    acordes.map(entrada => ({
      ...entrada,
      ...(entrada.nombre && { nombre: transponerNombreAcorde(entrada.nombre, semitonos) }),
      ...(entrada.digitacion && { digitacion: transponerDiagrama(entrada.digitacion, semitonos) }),
    })),
  ))
  return transponerDiagrama(datos, semitonos)
}

export function transponerPizarra(pizarra, semitonos) {
  if (!Number.isSafeInteger(semitonos)) throw new Error(tr('La transposición debe ser un número entero de semitonos.'))
  if (!semitonos || !pizarra.elementos.length) return pizarra
  const desplazamiento = desplazamientoPizarra(pizarra) + semitonos
  if (!Number.isSafeInteger(desplazamiento)) throw new Error(tr('El desplazamiento de la pizarra es demasiado grande.'))
  const { desplazamiento: _anterior, ...datos } = pizarra
  return { ...datos, ...(desplazamiento ? { desplazamiento } : {}), elementos: pizarra.elementos.map(elemento => ({
    ...elemento,
    datos: transponerElemento(elemento, semitonos),
  })) }
}

export function reiniciarTransposicionPizarra(pizarra) {
  if (!pizarra.elementos.length) {
    const { desplazamiento: _anterior, ...datos } = pizarra
    return datos
  }
  return transponerPizarra(pizarra, -desplazamientoPizarra(pizarra))
}

export function leerPizarra(storage) {
  const texto = storage.getItem(CLAVE_PIZARRA)
  if (texto === null) return pizarraVacia()
  return normalizarPizarra(JSON.parse(texto))
}

function normalizarElemento(tipo, datos) {
  if (tipo === 'acorde') return normalizarAcorde(datos)
  if (tipo === 'bloque') return normalizarBloque(datos)
  if (tipo === 'arpegio') return normalizarArpegio(datos)
  const escala = normalizarEscala(datos)
  const acordes = Array.isArray(datos.resaltado?.acordes) ? datos.resaltado.acordes.filter(acorde =>
    typeof acorde?.id === 'string' && typeof acorde.nombre === 'string' && typeof acorde.tonica === 'string' && /^[A-G][#b]?$/.test(acorde.tonica),
  ).map(({ id, nombre, tonica }) => ({ id, nombre, tonica })) : []
  if (!acordes.length) return escala
  const seleccionado = acordes.some(acorde => acorde.id === datos.resaltado.seleccionado) ? datos.resaltado.seleccionado : null
  return { ...escala, resaltado: { acordes, seleccionado } }
}

export function normalizarPizarra(datos) {
  if (![1, 2].includes(datos?.version) || !Array.isArray(datos.elementos)) throw new Error(tr('Formato de pizarra inválido'))
  if (datos.desplazamiento !== undefined && !Number.isSafeInteger(datos.desplazamiento)) throw new Error(tr('Desplazamiento de pizarra inválido'))
  const ids = new Set()
  return {
    version: datos.version,
    ...(datos.desplazamiento ? { desplazamiento: datos.desplazamiento } : {}),
    elementos: datos.elementos.map((elemento) => {
      if (!elemento || !tiposPizarra.has(elemento.tipo) || !elemento.datos ||
          typeof elemento.datos.id !== 'string' || !elemento.datos.id || ids.has(elemento.datos.id)) {
        throw new Error(tr('Elemento de pizarra inválido'))
      }
      ids.add(elemento.datos.id)
      return { tipo: elemento.tipo, datos: normalizarElemento(elemento.tipo, elemento.datos) }
    }),
  }
}

export function guardarPizarra(storage, pizarra) {
  storage.setItem(CLAVE_PIZARRA, JSON.stringify(documentoPizarra(pizarra)))
}

export function ponerElemento(pizarra, tipo, datos) {
  const original = pizarra.elementos.find(actual => actual.tipo === tipo && actual.datos.id === datos.id)
  const elemento = { tipo, datos: normalizarElemento(tipo, { ...original?.datos, ...datos, id: datos.id ?? globalThis.crypto.randomUUID() }) }
  const existe = pizarra.elementos.some(actual => actual.datos.id === elemento.datos.id)
  return { ...pizarra, version: elemento.datos.contexto ? 2 : pizarra.version, elementos: existe
    ? pizarra.elementos.map((actual) => actual.datos.id === elemento.datos.id ? elemento : actual)
    : [...pizarra.elementos, elemento] }
}

// El formato histórico permanece intacto hasta que se guarda una representación nueva.
export function documentoPizarra(datos) {
  if (![1, 2].includes(datos.version)) throw new Error(tr('Formato de pizarra inválido'))
  const tieneContexto = ({ tipo, datos }) => tipo === 'bloque'
    ? seccionesBloque(datos).flat().some(a => a.digitacion?.contexto)
    : datos.contexto
  if (datos.version === 1 && !datos.elementos.some(tieneContexto)) return datos
  return { ...datos, version: 2, elementos: datos.elementos.map(({ tipo, datos }) => ({
    tipo, datos: tipo !== 'bloque' ? conContexto(datos) : conSeccionesBloque(datos,
      seccionesBloque(datos).map(lista => lista.map(a => a.digitacion ? { ...a, digitacion: conContexto(a.digitacion) } : a))),
  })) }
}
