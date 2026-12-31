import VolverInicio from './VolverInicio'

export default function EncabezadoSeccion({ titulo, compacto = false, acciones }) {
  return (
    <header className={`columna-encabezado cabecera-seccion ${compacto ? 'cabecera-pizarra' : 'mb-4'}`}>
      <VolverInicio />
      <h1 className="text-center text-xl font-normal uppercase tracking-widest">{titulo}</h1>
      <div className="acciones-seccion">{acciones}</div>
    </header>
  )
}
