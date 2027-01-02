import { Plus, Timer, WandSparkles } from 'lucide-react'
import { useCuenta } from '../context/cuenta'
import { tr } from '../i18n/index.js'
import { esViento } from '../lib/instrumentos/registro'

export function Herramienta({ icono: Icono, children, ...props }) {
  return <button type="button" className="herramienta" {...props}>
    <Icono size={17} aria-hidden="true" /> {children}
  </button>
}

export function AgregarEscala(props) {
  return <Herramienta icono={Plus} aria-label={tr('Agregar escala')} {...props}>{tr('Escala')}</Herramienta>
}

export function AbrirTapTempo({ onClick }) {
  return <Herramienta icono={Timer} onClick={onClick}>Tap Tempo</Herramienta>
}

export function HerramientasAcordes({ disabled, onArpegio, onBloque, onAcorde, onGenerador }) {
  const { activo } = useCuenta()
  const viento = esViento({ contexto: { instrumento: activo } })
  return <>
    <Herramienta icono={Plus} disabled={disabled} onClick={onArpegio} aria-label={tr('+ Arpegio')}>{tr('Arpegio')}</Herramienta>
    <Herramienta icono={Plus} disabled={disabled} onClick={onBloque} aria-label={tr('+ Bloque')}>{tr('Bloque')}</Herramienta>
    {!viento && <Herramienta icono={Plus} disabled={disabled} onClick={onAcorde} aria-label={tr('+ Acorde')}>{tr('Acorde')}</Herramienta>}
    <Herramienta icono={WandSparkles} disabled={disabled} onClick={onGenerador}>
      {viento ? tr('Acorde') : tr('Generador')}
    </Herramienta>
  </>
}
