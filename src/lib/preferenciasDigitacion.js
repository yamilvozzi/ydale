import { tr } from '../i18n/index.js'
import { representacionDe } from './instrumentos/representacion.js'
import { esBajo } from './instrumentos/registro.js'

const campos = 'usuario_id,calidad,patron,digitacion,revision'
export const contextoBajo = { instrumento: 'bajo4', afinacion: 'estandar' }
const reglas = contexto => representacionDe({ contexto }).digitaciones
export class ConflictoDigitacion extends Error {
  constructor() {
    super(tr('Este patrón cambió en otro dispositivo.'))
  }
}

const revisionValida = valor => typeof valor === 'string' &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(valor)

function filaValida(fila, usuario, contexto) {
  return fila && fila.usuario_id === usuario && revisionValida(fila.revision) &&
    reglas(contexto).validarDigitacion(fila.calidad, fila.patron, fila.digitacion)
}

export function preferenciasValidas(filas, usuario) {
  const datos = new Map()
  if (Array.isArray(filas)) for (const fila of filas) {
    const contexto = fila?.contexto
    if (representacionDe({ contexto })?.digitaciones && filaValida(fila, usuario, contexto)) {
      datos.set(reglas(contexto).claveDigitacion(fila.calidad, fila.patron), fila)
    }
  }
  return datos
}

export function repositorioDigitaciones(cliente, contexto) {
  const bajo = esBajo({ contexto })
  const TABLA = bajo ? 'digitaciones_bajo4' : 'digitaciones_arpegios'
  const { mismaDigitacion, validarDigitacion, digitacionOriginal } = reglas(contexto)
  // La tabla de 4A contiene ambas variantes. La lectura conjunta conserva el contexto de cada fila.
  const columnas = bajo ? campos + ',instrumento,afinacion' : campos
  const identificar = fila => bajo
    ? { ...fila, contexto: { instrumento: fila.instrumento, afinacion: fila.afinacion } }
    : fila
  function clave(consulta, usuario, calidad, patron, revision) {
    if (bajo) consulta = consulta.eq('instrumento', contexto.instrumento).eq('afinacion', contexto.afinacion)
    return consulta.eq('usuario_id', usuario).eq('calidad', calidad).eq('patron', patron).eq('revision', revision)
  }

  async function confirmar(consulta, usuario) {
    const { data, error } = await consulta.select(columnas).maybeSingle()
    if (error?.code === '23505' || (!error && !data)) {
      throw new ConflictoDigitacion()
    }
    if (error || !filaValida(data, usuario, contexto)) throw new Error(tr('No se pudo confirmar el cambio en Supabase.'))
    if (bajo && (data.instrumento !== contexto.instrumento || data.afinacion !== contexto.afinacion)) {
      throw new ConflictoDigitacion()
    }
    return identificar(data)
  }

  return {
    async listar(usuario, signal) {
      const { data, error } = await cliente.from(TABLA).select(columnas).eq('usuario_id', usuario).abortSignal(signal)
      if (error || !Array.isArray(data)) throw new Error(tr('No se pudieron actualizar las digitaciones.'))
      return preferenciasValidas(data.map(identificar), usuario)
    },
    guardar(usuario, calidad, patron, digitacion, revision) {
      if (!validarDigitacion(calidad, patron, digitacion) ||
          mismaDigitacion(digitacion, digitacionOriginal(calidad, patron))) {
        throw new Error(tr('La digitación personalizada no es válida.'))
      }
      const tabla = cliente.from(TABLA)
      const valores = { digitacion, revision: globalThis.crypto.randomUUID() }
      const consulta = revision
        ? clave(tabla.update(valores), usuario, calidad, patron, revision)
        : tabla.insert({ ...valores, ...(bajo && { instrumento: contexto.instrumento, afinacion: contexto.afinacion }), usuario_id: usuario, calidad, patron })
      return confirmar(consulta, usuario)
    },
    restablecer(usuario, calidad, patron, revision) {
      return confirmar(clave(cliente.from(TABLA).delete(), usuario, calidad, patron, revision), usuario)
    },
  }
}
