import { claseDeNota } from './circuloQuintas.js'
import { desplazamientoPizarra, TIPOS_DIAPASON_PIZARRA } from './pizarra.js'

const tonicaReferencia = datos => datos.escalaReferencia?.tonica

function grafiaVigente(grafia, actual) {
  return grafia?.actual === actual ? grafia : undefined
}

/** Una edición de tónica invalida únicamente el origen de esa tónica. */
export function conservarGrafiasVigentes(pizarra, anteriores) {
  if (!anteriores.size) return anteriores
  const grafias = new Map()
  for (const { tipo, datos } of pizarra.elementos) {
    if (!TIPOS_DIAPASON_PIZARRA.includes(tipo)) continue
    const anterior = anteriores.get(datos.id)
    const tonica = grafiaVigente(anterior?.tonica, datos.tonica)
    const referencia = grafiaVigente(anterior?.referencia, tonicaReferencia(datos))
    if (tonica || referencia) grafias.set(datos.id, { tonica, referencia })
  }
  return grafias
}

function registrarGrafia(actual, original) {
  return original ? { actual, original } : undefined
}

function recuperarGrafia(actual, grafia) {
  if (!grafia || claseDeNota(actual) !== claseDeNota(grafia.original)) return actual
  return grafia.original
}

/** Acompaña el resultado de la transposición. El registro vive en la sesión. */
export function revisarGrafiasTranspuestas(antes, despues, anteriores) {
  if (antes === despues) return { datos: despues, grafias: anteriores }
  const alOrigen = desplazamientoPizarra(despues) === 0
  const desdeOrigen = desplazamientoPizarra(antes) === 0
  const vigentes = conservarGrafiasVigentes(antes, anteriores)
  const originales = new Map(antes.elementos.map(({ datos }) => [datos.id, datos]))
  const grafias = new Map()
  const elementos = despues.elementos.map(elemento => {
    const { tipo, datos } = elemento
    if (!TIPOS_DIAPASON_PIZARRA.includes(tipo)) return elemento
    const anterior = vigentes.get(datos.id)
    const referenciaActual = tonicaReferencia(datos)
    if (alOrigen) {
      const tonica = recuperarGrafia(datos.tonica, anterior?.tonica)
      const referencia = recuperarGrafia(referenciaActual, anterior?.referencia)
      if (tonica === datos.tonica && referencia === referenciaActual) return elemento
      return { ...elemento, datos: {
        ...datos, tonica,
        ...(referencia ? { escalaReferencia: { ...datos.escalaReferencia, tonica: referencia } } : {}),
      } }
    }
    const original = originales.get(datos.id)
    const tonica = registrarGrafia(datos.tonica, desdeOrigen ? original.tonica : anterior?.tonica?.original)
    const referencia = registrarGrafia(referenciaActual, desdeOrigen ? tonicaReferencia(original) : anterior?.referencia?.original)
    if (tonica || referencia) grafias.set(datos.id, { tonica, referencia })
    return elemento
  })
  return { datos: alOrigen ? { ...despues, elementos } : despues, grafias }
}
