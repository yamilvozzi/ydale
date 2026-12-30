import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import MarcadorNota from './MarcadorNota'
import LineasDiapason from './LineasDiapason'
import { AFINACION, notaEnTraste } from '../lib/escalas'
import { numerarTrasteAcorde } from '../lib/notasConAcordes'
import { ventanaAcorde } from '../lib/ventanaAcorde'

const ESTADOS = ['vacio', 'presionada', 'aire', 'muteada']

function estadoDelMarcador(posiciones) {
  const indice = posiciones.findIndex((estado) => estado === 'aire' || estado === 'muteada')
  return indice === -1 ? null : { indice, estado: posiciones[indice] }
}

/** Diapasón horizontal reutilizable para el editor y las fichas guardadas. */
export default function AcordeDiagrama({
  acorde,
  editable = false,
  onChange,
  modoTonica = false,
  onTonicaSeleccionada,
  compacto = !editable,
}) {
  const columnas = acorde.trastes.length
  const vista = ventanaAcorde(acorde, editable)
  const columnasVisuales = vista.trastes.length
  function ciclarCelda(cuerda, traste) {
    const posiciones = acorde.posiciones.map((fila) => [...fila])
    const actual = posiciones[cuerda][traste]

    if (modoTonica) {
      if (actual !== 'presionada') return
      const esTonica = acorde.tonica?.cuerda === cuerda && acorde.tonica?.traste === traste
      onChange({ ...acorde, tonica: esTonica ? null : { cuerda, traste } })
      onTonicaSeleccionada?.()
      return
    }

    const siguiente = ESTADOS[(ESTADOS.indexOf(actual) + 1) % ESTADOS.length]

    if (siguiente === 'aire' || siguiente === 'muteada') {
      posiciones[cuerda] = Array(columnas).fill('vacio')
    } else if (siguiente === 'presionada') {
      // Una cuerda al aire o muteada no puede tener a la vez un traste pisado.
      posiciones[cuerda] = posiciones[cuerda].map((estado) =>
        estado === 'aire' || estado === 'muteada' ? 'vacio' : estado
      )
    }

    posiciones[cuerda][traste] = siguiente
    const eraTonica = acorde.tonica?.cuerda === cuerda && acorde.tonica?.traste === traste
    const cuerdaPasaAEstadoAbierto = siguiente === 'aire' || siguiente === 'muteada'
    const debeLimpiarTonica =
      (eraTonica && siguiente !== 'presionada') ||
      (cuerdaPasaAEstadoAbierto && acorde.tonica?.cuerda === cuerda)
    onChange({
      ...acorde,
      posiciones,
      tonica: debeLimpiarTonica ? null : acorde.tonica,
    })
  }

  function ciclarMarcador(cuerda) {
    const posiciones = acorde.posiciones.map((fila) => [...fila])
    const marcador = estadoDelMarcador(posiciones[cuerda])
    if (!marcador) return

    if (modoTonica) {
      if (marcador.estado !== 'aire') return
      const esTonica = acorde.tonica?.cuerda === cuerda && acorde.tonica?.traste === marcador.indice
      onChange({ ...acorde, tonica: esTonica ? null : { cuerda, traste: marcador.indice } })
      onTonicaSeleccionada?.()
      return
    }

    const siguiente = marcador.estado === 'aire' ? 'muteada' : 'vacio'
    posiciones[cuerda][marcador.indice] = siguiente
    onChange({ ...acorde, posiciones })
  }

  const medidas = compacto
    ? {
        margen: 1.85,
        anchoTraste: 2.6,
        altoCuerda: 'h-7',
        numero: 'text-xs',
        marcador: 'size-5 text-sm',
        nota: '[--diametro-nota:16px]',
      }
    : {
        margen: 2.35,
        anchoTraste: columnasVisuales < 4 ? 3.5 : 8,
        altoCuerda: 'h-10 sm:h-12',
        numero: 'text-base',
        marcador: 'size-7 text-lg',
        nota: '[--diametro-nota:20px]',
      }
  const ancho = medidas.margen + columnasVisuales * medidas.anchoTraste
  const grilla = `${medidas.margen}rem repeat(${columnasVisuales}, minmax(0, 1fr))`

  return (
    <div className={`${compacto ? 'pb-3' : 'mx-auto pb-4'} ${medidas.nota} min-w-0 max-w-full`}
      style={{ width: `${ancho}rem` }} aria-label={tr('Diagrama de {{v0}}', { v0: cifrado(acorde.nombre) || tr('acorde') })}>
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

        {acorde.posiciones.map((fila, cuerda) => {
          const marcador = estadoDelMarcador(fila)
          const tonicaAbierta = marcador?.estado === 'aire' && acorde.tonica?.cuerda === cuerda && acorde.tonica?.traste === marcador.indice
          const opcionalAbierta = marcador?.estado === 'aire' && acorde.opcional?.cuerda === cuerda && acorde.opcional?.traste === marcador.indice
          const contenidoAbierto = marcador?.estado === 'aire'
            ? <MarcadorNota nota={AFINACION[cuerda]} esTonica={tonicaAbierta} esOpcional={opcionalAbierta} /> : '×'
          // Hay seis cuerdas y sólo cinco espacios entre ellas: la última fila
          // dibuja la sexta cuerda, pero no agrega altura debajo del diapasón.
          const altoFila = cuerda === acorde.posiciones.length - 1 ? 'h-px' : medidas.altoCuerda
          return (
            <div key={cuerda} className="contents">
              <div className={`relative ${altoFila}`}>
                <LineasDiapason />
                {marcador && (
                  editable ? (
                    <button
                      type="button"
                      onClick={() => ciclarMarcador(cuerda)}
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

              {vista.indicesPorCuerda[cuerda].map((traste, columnaVisual) => {
                const estado = traste === null ? 'vacio' : fila[traste]
                const esTonica = acorde.tonica?.cuerda === cuerda && acorde.tonica?.traste === traste
                const esBajo = acorde.bajo?.cuerda === cuerda && acorde.bajo?.traste === traste
                const esOpcional = acorde.opcional?.cuerda === cuerda && acorde.opcional?.traste === traste
                const numero = vista.trastes[columnaVisual].trim()
                const nota = /^\d+$/.test(numero) ? notaEnTraste(AFINACION[cuerda], Number(numero)) : null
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
