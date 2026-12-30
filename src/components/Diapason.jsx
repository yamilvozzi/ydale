import { cifrado } from '../lib/notacion.js'
import { tr } from '../i18n/index.js'
import MarcadorNota from './MarcadorNota'
import LineasDiapason from './LineasDiapason'
import {
  AFINACION,
  CANTIDAD_TRASTES,
  PUNTOS_DE_TRASTE,
  TRASTES_DE_REFERENCIA,
  notaEnTraste,
} from '../lib/escalas'

function descripcionMarcador(marcador) {
  if (!marcador) return ''
  const { etiquetaIntervalo, esBajo, esOpcional, esReferencia, esTonica, esNotaBlues } = marcador
  const clase = esReferencia ? tr('escala de referencia') : esTonica ? tr('tónica') : esNotaBlues ? tr('blue note') : tr('seleccionada')
  return `${etiquetaIntervalo ? tr(', grado {{v0}}', { v0: etiquetaIntervalo }) : ''}${esBajo ? tr(', bajo') : ''}${esOpcional ? tr(', opcional') : ''}, ${clase}`
}

/** Geometría compartida por escalas y propuestas de acordes. */
export default function Diapason({ etiqueta, cantidadTrastes = CANTIDAD_TRASTES, conPuntos = false, obtenerMarcador = () => null }) {
  const trastes = Array.from({ length: cantidadTrastes }, (_, indice) => indice + 1)
  const ampliado = cantidadTrastes > CANTIDAD_TRASTES

  return (
    <div
      className={`w-full pb-3 ${ampliado ? 'diapason-ampliado' : 'min-w-[760px]'}`}
      style={{ '--diapason-trastes': cantidadTrastes }}
      aria-label={etiqueta}
    >
      <div className="diapason-columnas mb-6">
        <div />
        {trastes.map((traste) => (
          <div
            key={traste}
            className="-translate-y-1 text-center text-sm font-bold text-butter sm:text-base"
          >
            {TRASTES_DE_REFERENCIA.includes(traste) || traste === cantidadTrastes ? traste : null}
          </div>
        ))}
      </div>

      <div className="diapason-columnas">
        {AFINACION.map((notaAlAire, cuerda) => {
          const marcadorAbierto = obtenerMarcador(cuerda, 0, notaAlAire)
          const notaAbiertaPertenece = Boolean(marcadorAbierto)
          const esTonicaAbierta = marcadorAbierto?.esTonica
          const esNotaBluesAbierta = marcadorAbierto?.esNotaBlues
          const altoFila = cuerda === AFINACION.length - 1 ? 'h-0' : 'h-9 sm:h-11'

          return (
            <div key={`${notaAlAire}-${cuerda}`} className="contents">
              <div
                className={`relative ${altoFila}`}
                aria-label={tr('Cuerda {{v0}}, {{v1}} al aire{{v2}}', { v0: cuerda + 1, v1: cifrado(marcadorAbierto?.nota ?? notaAlAire), v2: descripcionMarcador(marcadorAbierto) })}
              >
                <LineasDiapason />
                {notaAbiertaPertenece && (
                  <MarcadorNota
                    nota={marcadorAbierto.etiquetaIntervalo ?? marcadorAbierto.nota ?? notaAlAire}
                    gradoDestacado={marcadorAbierto.gradoDestacado}
                    esTonica={esTonicaAbierta}
                    esNotaBlues={esNotaBluesAbierta}
                    esOpcional={marcadorAbierto.esOpcional}
                    esAtenuada={marcadorAbierto.esAtenuada}
                    esReferencia={marcadorAbierto.esReferencia}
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
                    aria-label={tr('Cuerda {{v0}}, traste {{v1}}, {{v2}}{{v3}}', { v0: cuerda + 1, v1: traste, v2: cifrado(marcador?.nota ?? nota), v3: descripcionMarcador(marcador) })}
                    className={`relative ${altoFila}`}
                  >
                    <LineasDiapason traste cejuela={traste === 1} />
                    {conPuntos && PUNTOS_DE_TRASTE[traste]?.includes(cuerda) &&
                      <span aria-hidden="true" className="diagrama-punto-traste" />}
                    {pertenece && (
                      <MarcadorNota
                        nota={marcador.etiquetaIntervalo ?? marcador.nota ?? nota}
                        gradoDestacado={marcador.gradoDestacado}
                        esTonica={esTonica}
                        esNotaBlues={esNotaBlues}
                        esOpcional={marcador.esOpcional}
                        esAtenuada={marcador.esAtenuada}
                        esReferencia={marcador.esReferencia}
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
