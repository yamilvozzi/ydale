import { Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Toda la Pizarra comparte una sola escucha. El contexto se crea recién
// al pulsar y se libera al terminar, al cambiar de selección o al salir.
let detenerActual

export default function EscucharPizarra({ alturas, simultaneo = false, etiqueta, onNota }) {
  const [sonando, setSonando] = useState(false)
  const [error, setError] = useState(false)
  const detener = useRef(null)
  const clave = alturas.join(',')
  useEffect(() => () => detener.current?.(), [clave])

  async function reproducir() {
    const estabaSonando = detener.current
    detenerActual?.()
    if (estabaSonando) return
    setError(false)
    let audio
    const avisos = []
    function parar() {
      if (detenerActual === parar) detenerActual = null
      detener.current = null
      setSonando(false)
      avisos.forEach(clearTimeout)
      onNota?.(null)
      if (audio && audio.state !== 'closed') audio.close()
      document.removeEventListener('visibilitychange', parar)
    }
    try {
      audio = new AudioContext()
      detenerActual = detener.current = parar
      setSonando(true)
      document.addEventListener('visibilitychange', parar)
      await audio.resume()
      if (detener.current !== parar) return
      const inicio = audio.currentTime + 0.025
      const duracion = simultaneo ? 1.8 : 0.65
      alturas.forEach((midi, i) => {
        const t = inicio + i * (simultaneo ? 0.016 : 0.34)
        if (onNota) avisos.push(setTimeout(() => onNota(midi), (t - audio.currentTime) * 1000))
        const oscilador = audio.createOscillator()
        const volumen = audio.createGain()
        oscilador.type = 'triangle'
        oscilador.frequency.value = 440 * 2 ** ((midi - 69) / 12)
        volumen.gain.setValueAtTime(0, t)
        volumen.gain.linearRampToValueAtTime(simultaneo ? 0.12 : 0.24, t + 0.012)
        volumen.gain.exponentialRampToValueAtTime(0.0001, t + duracion)
        oscilador.connect(volumen).connect(audio.destination)
        if (i === alturas.length - 1) oscilador.onended = () => {
          if (detener.current === parar) parar()
        }
        oscilador.start(t)
        oscilador.stop(t + duracion)
      })
    } catch {
      if (!audio || detener.current === parar) {
        parar()
        setError(true)
      }
    }
  }

  return <>
    <button type="button" className="lab-escuchar" aria-label={sonando ? 'Detener' : etiqueta}
      title={sonando ? 'Detener' : etiqueta} disabled={!alturas.length} onClick={reproducir}>
      {sonando ? <Square size={14} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
    </button>
    {error && <span role="alert" className="text-xs">Audio no disponible</span>}
  </>
}
