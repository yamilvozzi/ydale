import MarcadorNota from './MarcadorNota'
import LineasDiapason from './LineasDiapason'
import {
  AFINACION,
  CANTIDAD_TRASTES,
  TRASTES_DE_REFERENCIA,
  notaEnTraste,
} from '../lib/escalas'

/** Geometría compartida por escalas y propuestas de acordes. */
export default function Diapason({ etiqueta, obtenerMarcador = () => null, ventana }) {
  const inicio = Math.max(1, ventana?.inicio ?? 1)
  const trastes = Array.from({ length: (ventana?.fin ?? CANTIDAD_TRASTES) - inicio + 1 }, (_, indice) => indice + inicio)
  const columnas = ventana ? { gridTemplateColumns: `2rem repeat(${trastes.length}, minmax(1.875rem, 1fr))` } : undefined

  return (
    <div
      className={ventana ? 'mx-auto w-full max-w-xl pb-3' : 'w-full min-w-[760px] pb-3'}
      aria-label={etiqueta}
    >
      <div style={columnas} className="mb-6 grid grid-cols-[2.75rem_repeat(15,minmax(2.25rem,1fr))]">
        <div />
        {trastes.map((traste) => (
          <div
            key={traste}
            className="-translate-y-1 text-center text-sm font-bold text-butter sm:text-base"
          >
            {ventana || TRASTES_DE_REFERENCIA.includes(traste) ? traste : null}
          </div>
        ))}
      </div>

      <div style={columnas} className="grid grid-cols-[2.75rem_repeat(15,minmax(2.25rem,1fr))]">
        {AFINACION.map((notaAlAire, cuerda) => {
          const marcadorAbierto = ventana?.inicio > 0 ? null : obtenerMarcador(cuerda, 0, notaAlAire)
          const notaAbiertaPertenece = Boolean(marcadorAbierto)
          const esTonicaAbierta = marcadorAbierto?.esTonica
          const esNotaBluesAbierta = marcadorAbierto?.esNotaBlues
          const altoFila = cuerda === AFINACION.length - 1 ? 'h-0' : 'h-9 sm:h-11'

          return (
            <div key={`${notaAlAire}-${cuerda}`} className="contents">
              <div
                className={`relative ${altoFila}`}
                data-sonando={marcadorAbierto?.sonando || undefined}
                aria-label={`Cuerda ${cuerda + 1}, ${marcadorAbierto?.nota ?? notaAlAire} al aire${marcadorAbierto?.etiquetaIntervalo ? `, grado ${marcadorAbierto.etiquetaIntervalo}` : ''}${marcadorAbierto?.esBajo ? ', bajo' : ''}${marcadorAbierto?.esOpcional ? ', opcional' : ''}${
                  notaAbiertaPertenece
                    ? esTonicaAbierta
                      ? ', tónica'
                      : esNotaBluesAbierta
                        ? ', blue note'
                        : ', seleccionada'
                    : ''
                }`}
              >
                {ventana?.inicio > 0
                  ? <span className="diagrama-marcador text-xs text-butter-muted">{notaAlAire}</span>
                  : <LineasDiapason />}
                {notaAbiertaPertenece && (
                  <MarcadorNota
                    nota={marcadorAbierto.etiquetaIntervalo ?? marcadorAbierto.nota ?? notaAlAire}
                    gradoDestacado={marcadorAbierto.gradoDestacado}
                    esTonica={esTonicaAbierta}
                    esNotaBlues={esNotaBluesAbierta}
                    esOpcional={marcadorAbierto.esOpcional}
                    esAtenuada={marcadorAbierto.esAtenuada}
                  />
                )}
              </div>

              {trastes.map((traste) => {
                const nota = notaEnTraste(notaAlAire, traste)
                const marcador = obtenerMarcador(cuerda, traste, nota)
                const pertenece = Boolean(marcador)
                const esTonica = marcador?.esTonica
                const esNotaBlues = marcador?.esNotaBlues

                return (
                  <div
                    key={traste}
                    data-sonando={marcador?.sonando || undefined}
                    aria-label={`Cuerda ${cuerda + 1}, traste ${traste}, ${marcador?.nota ?? nota}${marcador?.etiquetaIntervalo ? `, grado ${marcador.etiquetaIntervalo}` : ''}${marcador?.esBajo ? ', bajo' : ''}${marcador?.esOpcional ? ', opcional' : ''}${
                      pertenece
                        ? esTonica
                          ? ', tónica'
                          : esNotaBlues
                            ? ', blue note'
                            : ', seleccionada'
                        : ''
                    }`}
                    className={`relative ${altoFila}`}
                  >
                    <LineasDiapason traste cejuela={traste === 1} />
                    {pertenece && (
                      <MarcadorNota
                        nota={marcador.etiquetaIntervalo ?? marcador.nota ?? nota}
                        gradoDestacado={marcador.gradoDestacado}
                        esTonica={esTonica}
                        esNotaBlues={esNotaBlues}
                        esOpcional={marcador.esOpcional}
                        esAtenuada={marcador.esAtenuada}
                      />
                    )}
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
