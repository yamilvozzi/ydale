import { tr } from '../i18n/index.js'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function VolverInicio() {
  return (
    <Link to="/" aria-label={tr('Volver al inicio')} className="accion-plana inline-flex min-h-11 min-w-11 justify-center w-fit items-center gap-1 rounded-lg px-2 text-sm">
      <ChevronLeft size={20} /> <span className="hidden sm:inline">{tr('ATRÁS')}</span>
    </Link>
  )
}
