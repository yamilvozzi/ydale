import { tr } from '../i18n/index.js'
import { representacionDe } from './instrumentos/representacion.js'
import { escrita } from './instrumentos/trompeta.js'
import { tituloEscala, etiquetaIntervalo } from './escalas.js'
import { cifradoArpegio } from './arpegios.js'
import { cifrado } from './notacion.js'
import { componerEscala } from './teoria/escalas.js'

const altura = ({ nota, octava }) => cifrado(nota) + octava
export function vistaTrompeta(datos, vista, referencia) {
  const { notas, registros, inicio } = representacionDe(datos).secuencia(datos, vista)
  const campo = vista.escrita ? 'parte' : 'real'
  const convertir = nota => vista.escrita ? escrita({ nota, octava: 4 }).nota : nota
  const visible = { ...datos, tonica: convertir(datos.tonica) }
  const nombre = datos.tipo ? tituloEscala(visible) : cifradoArpegio(visible)
  const lectura = tr(vista.escrita ? 'Escrita' : 'Concierto')
  const escala = datos.escalaReferencia
  const guia = referencia && escala ? componerEscala(escala.tonica, escala.tipo)
    .map(n => cifrado(convertir(n.nombre))).join(' · ') : ''
  return {
    titulo: lectura + ' · ' + nombre,
    original: vista.escrita ? tr('Concierto') + ' · ' + (datos.tipo ? tituloEscala(datos) : cifradoArpegio(datos)) : '',
    leyenda: tr('Pistones 1–2–3 de arriba abajo · ● presionado · ○ libre · H armónico'),
    guia, inicio: inicio.midi,
    registros: registros.map(r => ({ valor: r.midi, texto: altura(r[campo]) + (r.descendente ? ' ↓' : ' ↑') })),
    notas: notas.map(n => ({
      ...n, nombre: altura(n[campo]), intervalo: etiquetaIntervalo(n.grado, n.semitonos),
      principal: vista.modo === 'Grados' ? etiquetaIntervalo(n.grado, n.semitonos) : altura(n[campo]),
      secundaria: vista.modo === 'Grados' ? altura(n[campo]) : etiquetaIntervalo(n.grado, n.semitonos),
    })),
  }
}
