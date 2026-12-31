import { nombreAplicacion } from '../marca.js'
import { tr } from '../i18n/index.js'
import { useEffect, useState } from 'react'
import { useCuenta } from '../context/cuenta'
import { CLAVE_PIZARRA, normalizarPizarra } from '../lib/pizarra'
import { botonPizarra } from './DialogoPizarra'

export default function RecuperarPizarra() {
  const { propietarioLegado, espacio, cliente, accederSesion } = useCuenta()
  const [borrador, setBorrador] = useState(null)
  const [estado, setEstado] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const marca = `${espacio}:recuperacion-pizarra`

  useEffect(() => {
    if (!propietarioLegado) return
    let vigente = true
    async function comprobar() {
      try {
        accederSesion()
        const original = localStorage.getItem(CLAVE_PIZARRA)
        if (!original) return
        const bytes = new TextEncoder().encode(original)
        const digest = await crypto.subtle.digest('SHA-256', bytes)
        const huella = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
        if (vigente && localStorage.getItem(marca) !== huella) setBorrador({ original, huella })
      } catch { /* El borrador original se conserva si falla el almacenamiento local. */ }
    }
    comprobar()
    return () => { vigente = false }
  }, [accederSesion, marca, propietarioLegado])

  function descargar() {
    accederSesion()
    const url = URL.createObjectURL(new Blob([borrador.original], { type: 'application/json' }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = nombreAplicacion + '-pizarra-anterior.json'
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function recuperar() {
    setOcupado(true)
    setEstado('')
    try {
      let contenido = null
      try { contenido = normalizarPizarra(JSON.parse(borrador.original)) } catch { /* Respaldar el texto tal como está. */ }
      const { data, error } = await cliente.rpc('ydale_recuperar_borrador', {
        p_original: borrador.original,
        p_contenido: contenido,
      })
      if (error || !data?.id) throw new Error(tr('Recuperación sin confirmar'))
      accederSesion()
      try { localStorage.setItem(marca, borrador.huella) } catch { /* El servidor reconoce el mismo borrador. */ }
      setBorrador(null)
      setEstado(data.pizarra_id ? tr('Encontrá tu borrador como Pizarra recuperada en la biblioteca.')
        : tr('Se guardó el archivo original en tu cuenta. Su formato o tamaño impide abrirlo en la biblioteca.'))
    } catch {
      setEstado(tr('No se pudo recuperar el borrador. Revisá la conexión o descargá una copia.'))
    } finally {
      setOcupado(false)
    }
  }

  if (!borrador && !estado) return null
  return <div className="rounded-lg border border-borde p-3 text-sm text-butter-muted">
    {borrador && <>
      <p>{tr('Hay un borrador de la versión anterior en este dispositivo.')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={botonPizarra} disabled={ocupado} onClick={recuperar}>
          {ocupado ? tr('Recuperando…') : tr('Recuperar borrador')}
        </button>
        <button type="button" className={botonPizarra} onClick={descargar}>{tr('Descargar copia')}</button>
      </div>
    </>}
    {estado && <p role="status">{estado}</p>}
  </div>
}
