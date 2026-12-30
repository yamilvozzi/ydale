import { tr } from '../i18n/index.js'
import { claveDigitacion, digitacionOriginal } from './cagedArpegios.js'
import { mismaDigitacion, validarDigitacion } from './digitacionesArpegio.js'

const campos = 'usuario_id,calidad,patron,digitacion,revision'
const TABLA = 'digitaciones_arpegios'
export class ConflictoDigitacion extends Error {
  constructor() {
    super(tr('Este patrón cambió en otro dispositivo.'))
  }
}

const revisionValida = valor => typeof valor === 'string' &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(valor)

function filaValida(fila, usuario) {
  return fila && fila.usuario_id === usuario && revisionValida(fila.revision) &&
    validarDigitacion(fila.calidad, fila.patron, fila.digitacion)
}

export function preferenciasValidas(filas, usuario) {
  const datos = new Map()
  if (Array.isArray(filas)) for (const fila of filas) {
    if (filaValida(fila, usuario)) datos.set(claveDigitacion(fila.calidad, fila.patron), fila)
  }
  return datos
}

export function repositorioDigitaciones(cliente) {
  function clave(consulta, usuario, calidad, patron, revision) {
    return consulta.eq('usuario_id', usuario).eq('calidad', calidad).eq('patron', patron).eq('revision', revision)
  }

  async function confirmar(consulta, usuario) {
    const { data, error } = await consulta.select(campos).maybeSingle()
    if (error?.code === '23505' || (!error && !data)) {
      throw new ConflictoDigitacion()
    }
    if (error || !filaValida(data, usuario)) throw new Error(tr('No se pudo confirmar el cambio en Supabase.'))
    return data
  }

  return {
    async listar(usuario, signal) {
      const { data, error } = await cliente.from(TABLA).select(campos).eq('usuario_id', usuario).abortSignal(signal)
      if (error || !Array.isArray(data)) throw new Error(tr('No se pudieron actualizar las digitaciones.'))
      return preferenciasValidas(data, usuario)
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
        : tabla.insert({ ...valores, usuario_id: usuario, calidad, patron })
      return confirmar(consulta, usuario)
    },
    restablecer(usuario, calidad, patron, revision) {
      return confirmar(clave(cliente.from(TABLA).delete(), usuario, calidad, patron, revision), usuario)
    },
  }
}
