import { tr } from '../i18n/index.js'
import { useEffect, useRef, useState } from 'react'
import { pizarraVacia, ponerElemento, transponerPizarra, desplazamientoPizarra, reiniciarTransposicionPizarra } from '../lib/pizarra'
import { cambiosPizarra, guardarTrabajoPizarra, leerTrabajoPizarra } from '../lib/proyectosPizarra'
import { reordenarGrupo } from '../lib/ordenTarjetas'
import { copiarMusicaAPizarra } from '../lib/musicaRepertorio'
import { conservarGrafiasVigentes, revisarGrafiasTranspuestas } from '../lib/grafiasTransposicion'
import { useCuenta } from '../context/cuenta'

export function usePizarra() {
  const { espacio, accederSesion, grafiasPizarra } = useCuenta()
  const storage = {
    getItem: clave => localStorage.getItem(espacio + ':pizarra:v3') ?? localStorage.getItem(espacio + ':pizarra:v2') ?? localStorage.getItem(`${espacio}:${clave}`),
    setItem: (_clave, valor) => localStorage.setItem(espacio + ':pizarra:v3', valor),
  }
  const vigente = useRef(true)
  const [estado, setEstado] = useState(() => {
    try {
      return { ...leerTrabajoPizarra(storage), error: '', lecturaFallida: false }
    } catch {
      return { datos: pizarraVacia(), proyecto: null, error: tr('No se pudo abrir el borrador guardado en este dispositivo.'), lecturaFallida: true }
    }
  })

  useEffect(() => {
    vigente.current = true
    return () => { vigente.current = false }
  }, [])

  function persistir(datos, proyecto = estado.proyecto, cambioEnBiblioteca = false, nuevasGrafias) {
    if (!vigente.current) return false
    try { accederSesion() } catch { return false }
    try {
      guardarTrabajoPizarra(storage, datos, proyecto)
      grafiasPizarra.actuales = nuevasGrafias ?? conservarGrafiasVigentes(datos, grafiasPizarra.actuales)
      setEstado({ datos, proyecto, error: '', lecturaFallida: false })
      return true
    } catch {
      if (cambioEnBiblioteca) {
        setEstado({ datos, proyecto, lecturaFallida: false, error: tr('Se actualizó la biblioteca, pero no se pudo actualizar el borrador local de este dispositivo.') })
        return true
      }
      setEstado(actual => ({ ...actual, error: tr('No se pudo guardar el borrador en este dispositivo. Probá de nuevo.') }))
      return false
    }
  }

  function aplicarTransposicion(transformar) {
    if (estado.lecturaFallida) return false
    try {
      const resultado = revisarGrafiasTranspuestas(estado.datos, transformar(estado.datos), grafiasPizarra.actuales)
      return persistir(resultado.datos, estado.proyecto, false, resultado.grafias) ? resultado.datos : false
    } catch (error) {
      setEstado(actual => ({ ...actual, error: error.message }))
      return false
    }
  }

  function cargarTema(musica) {
    if (estado.lecturaFallida) return false
    try {
      return persistir(copiarMusicaAPizarra(musica), null, false, new Map())
    } catch (error) {
      setEstado(actual => ({ ...actual, error: error.message }))
      return false
    }
  }

  return {
    datos: estado.datos,
    proyecto: estado.proyecto,
    pendiente: cambiosPizarra(estado.datos, estado.proyecto),
    elementos: estado.datos.elementos,
    error: estado.error,
    lecturaFallida: estado.lecturaFallida,
    transponer: semitonos => aplicarTransposicion(datos => transponerPizarra(datos, semitonos)),
    desplazamiento: desplazamientoPizarra(estado.datos),
    reiniciarTransposicion: () => aplicarTransposicion(reiniciarTransposicionPizarra),
    cargarTema,
    guardar: (tipo, datos) => !estado.lecturaFallida && persistir(ponerElemento(estado.datos, tipo, datos)),
    actualizarElementos: transformar => {
      if (estado.lecturaFallida) return false
      const elementos = transformar(estado.datos.elementos)
      return elementos === estado.datos.elementos || persistir({ ...estado.datos, elementos })
    },
    reordenar: (tipo, ordenados) => !estado.lecturaFallida && persistir({ ...estado.datos, elementos: reordenarGrupo(estado.datos.elementos, tipo, ordenados) }),
    eliminar: (id) => persistir({ ...estado.datos, elementos: estado.datos.elementos.filter((elemento) => elemento.datos.id !== id) }),
    vaciar: () => persistir(pizarraVacia(), null, false, new Map()),
    abrirProyecto: ({ contenido, ...proyecto }) => persistir(contenido, { ...proyecto, base: contenido }, false, new Map()),
    confirmarGuardado: proyecto => persistir(estado.datos, { ...proyecto, base: estado.datos }, true),
    renombrarProyecto: (original, nuevo) => {
      if (original.id === estado.proyecto?.id && original.revision === estado.proyecto.revision) {
        persistir(estado.datos, { ...nuevo, base: estado.proyecto.base }, true)
      }
    },
    desvincularProyecto: id => {
      if (id === estado.proyecto?.id) persistir(estado.datos, null, true)
    },
  }
}
