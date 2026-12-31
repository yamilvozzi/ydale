import { tr } from '../../i18n/index.js'
import { useOutletContext } from 'react-router-dom'
import { useState } from 'react'
import { AbrirTapTempo } from '../HerramientasMusicales'
import SeccionTextoEditable from '../SeccionTextoEditable'
import TapTempoModal from '../TapTempoModal'

export default function Percusion() {
  const { tema, actualizarCampoLocal } = useOutletContext()
  const [tapAbierto, setTapAbierto] = useState(false)

  return (
    <div className="columna-encabezado flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex justify-center">
        <AbrirTapTempo onClick={() => setTapAbierto(true)} />
      </div>
      <SeccionTextoEditable
        temaId={tema.id}
        campo="percusion"
        valor={tema.percusion}
        onGuardado={(v) => actualizarCampoLocal('percusion', v)}
        titulo={tr('Percusión')}
        claseLectura="break-words text-left"
      />
      {tapAbierto && <TapTempoModal onCerrar={() => setTapAbierto(false)} />}
    </div>
  )
}
