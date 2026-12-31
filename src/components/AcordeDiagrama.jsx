import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import MarcadorNota from './MarcadorNota'
import LineasDiapason from './LineasDiapason'
import { vistaAcorde, representacionDe } from '../lib/instrumentos/representacion'

/** Diapasón horizontal reutilizable para el editor y las fichas guardadas. */
export default function AcordeDiagrama({
  acorde,
  editable = false,
  onChange,
  modoTonica = false,
  onTonicaSeleccionada,
  compacto = !editable,
}) {
  const { editarCelda, numerarTrasteAcorde } = representacionDe(acorde).editor
  const vista = vistaAcorde(acorde, editable)
  const columnasVisuales = vista.trastes.length
  function ciclarCelda(cuerda, traste, cejuela = false) {
    const cambio = editarCelda(acorde, cuerda, traste, modoTonica, cejuela)
    if (cambio === acorde) return
    onChange(cambio)
    if (modoTonica) onTonicaSeleccionada?.()
  }

  const medidas = compacto
    ? {
        margen: 1.85,
        anchoTraste: 2.6,
        altoCuerda: 'h-7',
        numero: 'text-xs',
        marcador: 'size-5 text-sm',
      }
    : {
        margen: 2.35,
        anchoTraste: columnasVisuales < 4 ? 3.5 : 8,
        altoCuerda: 'h-10 sm:h-12',
        numero: 'text-base',
        marcador: 'size-7 text-lg',
      }
  const ancho = medidas.margen + columnasVisuales * medidas.anchoTraste
  const grilla = `${medidas.margen}rem repeat(${columnasVisuales}, minmax(0, 1fr))`

  return (
    <div className={`${compacto ? 'pb-3' : 'mx-auto pb-6'} [--diametro-nota:20px] min-w-0 max-w-full`}
      style={{ width: `${ancho}rem`, minWidth: editable ? `${medidas.margen + columnasVisuales * 2.75}rem` : undefined }} aria-label={tr('Diagrama de {{v0}}', { v0: cifrado(acorde.nombre) || tr('acorde') })}>
      <div className="grid items-end" style={{ gridTemplateColumns: grilla }}>
        <div />
        {vista.trastes.map((traste, indice) =>
          editable ? (
            <label key={indice} className="flex min-w-0 justify-center px-px pb-6">
              <span className="sr-only">{tr('Número del traste')} {indice + 1}</span>
              <input
                value={traste}
                onChange={e => onChange(numerarTrasteAcorde(acorde, indice, e.target.value))}
                inputMode="numeric"
                aria-label={tr('Número del traste {{v0}}', { v0: indice + 1 })}
                className="w-full min-w-0 max-w-12 rounded border border-borde bg-fondo px-0.5 py-1.5 text-center text-base font-semibold tabular-nums text-butter focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal/30"
              />
            </label>
          ) : (
            <div key={indice} className={`pb-4 text-center font-semibold text-butter ${medidas.numero}`}>
              {traste}
            </div>
          )
        )}

        {vista.filas.map(({ abierta: marcador, celdas }, cuerda) => {
          const tonicaAbierta = marcador?.estado === 'aire' && marcador.esTonica
          const opcionalAbierta = marcador?.estado === 'aire' && marcador.esOpcional
          const contenidoAbierto = marcador?.estado === 'aire'
            ? <MarcadorNota nota={marcador.nota} esTonica={tonicaAbierta} esOpcional={opcionalAbierta} /> : <span className="rounded-full bg-superficie px-0.5 leading-none">×</span>
          const altoFila = cuerda === acorde.posiciones.length - 1 ? 'h-px' : medidas.altoCuerda
          return (
            <div key={cuerda} className="contents">
              <div className={`relative ${altoFila}`}>
                <LineasDiapason />
                {marcador && (
                  editable ? (
                    <button
                      type="button"
                      onClick={() => ciclarCelda(cuerda, marcador.indice, true)}
                      aria-label={tr('Cuerda {{v0}}, al aire: {{v1}}{{v2}}{{v3}}', { v0: cuerda + 1, v1: tr(marcador.estado), v2: tonicaAbierta ? tr(', tónica') : '', v3: opcionalAbierta ? tr(', opcional') : '' })}
                      className={`diagrama-marcador ${medidas.marcador} rounded-full font-semibold text-butter hover:bg-superficie focus:outline-none focus:ring-2 focus:ring-teal`}
                    >
                      {contenidoAbierto}
                    </button>
                  ) : (
                    <span aria-label={opcionalAbierta ? tr('Nota al aire opcional') : undefined} className={`diagrama-marcador font-semibold text-butter ${medidas.marcador}`}>
                      {contenidoAbierto}
                    </span>
                  )
                )}
              </div>

              {celdas.map(({ traste, estado, esTonica, esBajo, esOpcional, numero, nota }, columnaVisual) => {
                const marca = estado === 'presionada' && <MarcadorNota nota={nota} esTonica={esTonica} esOpcional={esOpcional} />
                return (
                  <div key={columnaVisual} className={`relative ${altoFila}`}
                    aria-label={!editable && esOpcional ? tr('Nota {{v0}} opcional', { v0: cifrado(nota) || '' }) : undefined}>
                    <LineasDiapason traste cejuela={columnaVisual === 0} />
                    {editable ? (
                      <button
                        type="button"
                        onClick={() => ciclarCelda(cuerda, traste)}
                        aria-label={tr('Cuerda {{v0}}, traste {{v1}}: {{v2}}{{v3}}{{v4}}{{v5}}', { v0: cuerda + 1, v1: numero || tr('sin definir ({{v0}})', { v0: traste + 1 }), v2: tr(estado), v3: esTonica ? tr(', tónica') : '', v4: esBajo ? tr(', bajo') : '', v5: esOpcional ? tr(', opcional') : '' })}
                        className={`acorde-celda absolute inset-x-0 top-0 ${medidas.altoCuerda} -translate-y-1/2 ${modoTonica && estado !== 'presionada' ? 'cursor-not-allowed opacity-60' : 'hover:bg-superficie/40'} focus:z-10 focus:outline-none focus:ring-2 focus:ring-teal`}
                      >
                        {marca}
                      </button>
                    ) : marca}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
