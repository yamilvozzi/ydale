import { tr } from '../i18n/index.js'
import { representacionDe } from './instrumentos/representacion.js'
import { escrita } from './instrumentos/trompeta.js'
import { tituloEscala, etiquetaIntervalo } from './escalas.js'
import { tituloArpegio } from './arpegios.js'
import { cifrado } from './notacion.js'
import { componerEscala } from './teoria/escalas.js'

const altura = ({ nota, octava }) => cifrado(nota) + octava
const convertirNota = (nota, escritaActiva) => escritaActiva ? escrita({ nota, octava: 4 }).nota : nota
export function tituloTrompeta(datos, escritaActiva) {
  const visible = { ...datos, tonica: convertirNota(datos.tonica, escritaActiva) }
  return datos.tipo ? tituloEscala(visible) : tituloArpegio(visible)
}

export function vistaTrompeta(datos, vista, referencia) {
  const { notas, registros, inicio } = representacionDe(datos).secuencia(datos, vista)
  const campo = vista.escrita ? 'parte' : 'real'
  const escala = datos.escalaReferencia
  const guia = referencia && escala ? componerEscala(escala.tonica, escala.tipo)
    .map(n => cifrado(convertirNota(n.nombre, vista.escrita))).join(' · ') : ''
  return {
    titulo: tituloTrompeta(datos, vista.escrita),
    lectura: tr(vista.escrita ? 'Tonalidad escrita' : 'Tonalidad de concierto'),
    leyenda: tr('Pistones 1–2–3 de arriba abajo · ● presionado · ○ libre · H armónico'),
    guia, inicio: inicio.midi,
    registros: registros.map(r => ({ valor: r.midi, texto: tr(r.descendente ? 'Desde {{v0}} en descenso' : 'Desde {{v0}} en ascenso', { v0: altura(r[campo]) }) })),
    notas: notas.map(n => ({
      ...n, nombre: altura(n[campo]), intervalo: etiquetaIntervalo(n.grado, n.semitonos),
      principal: vista.modo === 'Grados' ? etiquetaIntervalo(n.grado, n.semitonos) : altura(n[campo]),
      secundaria: vista.modo === 'Grados' ? altura(n[campo]) : etiquetaIntervalo(n.grado, n.semitonos),
    })),
  }
}
