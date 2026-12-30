import { cifrado } from '../lib/notacion.js'

/** El círculo y su texto comparten centro y escala en todos los diapasones. */
export default function MarcadorNota({ nota, esTonica = false, esNotaBlues = false, esOpcional = false, esAtenuada = false,
  esReferencia = false, gradoDestacado }) {
  const rotulo = cifrado(nota)
  if (esReferencia) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className="diagrama-marcador diagrama-nota diagrama-nota-referencia">
      <circle cx="12" cy="12" r="8.8" />
    </svg>
  }
  return (
    <svg
      aria-hidden="true"
      data-grado={gradoDestacado}
      viewBox="0 0 24 24"
      className={`diagrama-marcador diagrama-nota ${
        esTonica ? 'diagrama-nota-tonica' : esNotaBlues ? 'diagrama-nota-blues' : ''
      } ${esOpcional ? 'diagrama-nota-opcional' : ''} ${esAtenuada ? 'diagrama-nota-atenuada' : ''}`}
    >
      <circle cx="12" cy="12" r="11.5" />
      {nota && (
        <text style={rotulo.length > 2 ? { fontSize: 24 / rotulo.length } : undefined} x="12" y="12" textAnchor="middle" dominantBaseline="central">
          {rotulo}
        </text>
      )}
    </svg>
  )
}
