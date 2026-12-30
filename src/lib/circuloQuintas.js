import { tr } from '../i18n/index.js'
import { claseDeNota } from './teoria/notas.js'
import { armonizarTonalidad } from './teoria/escalas.js'
export { claseDeNota }

export const TONALIDADES_CIRCULO = [
  ['C', 'A'], ['G', 'E'], ['D', 'B'], ['A', 'F#'],
  ['E', 'C#'], ['B', 'G#'], ['F#', 'D#'], ['Db', 'Bb'],
  ['Ab', 'F'], ['Eb', 'C'], ['Bb', 'G'], ['F', 'D'],
].map(([mayor, menor]) => ({ mayor, menor }))

const GRADOS = {
  mayor: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  menor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'],
}
export const mostrarNota = (nota) => nota.replaceAll('#', '♯').replaceAll('b', '♭')
export const nombreAcorde = (tonica, modo) => mostrarNota(tonica) + (modo === 'menor' ? 'm' : modo === 'disminuido' ? '°' : '')

export function calcularTonalidad(tonica, modo) {
  const { armadura, acordes, relativa } = armonizarTonalidad(tonica, modo)
  return {
    tonica, modo, armadura,
    acordes: acordes.map((acorde, i) => ({
      ...acorde,
      nombre: nombreAcorde(acorde.tonica, acorde.modo),
      grado: GRADOS[modo][i],
      nivel: i === 0 ? 'tonica' : acorde.modo === 'disminuido' ? 'disminuido' : [3, 4].includes(i) ? 'principal' : 'diatonico',
    })),
    relativa: nombreAcorde(relativa.tonica, relativa.modo),
    descripcionArmadura: armadura === 0 ? tr('Sin alteraciones') : `${Math.abs(armadura)}${armadura < 0 ? '♭' : '♯'}`,
  }
}

export function sectoresCirculo(tonalidad) {
  return TONALIDADES_CIRCULO.flatMap((par, indice) => ['mayor', 'menor'].map((modo) => {
    const acorde = tonalidad.acordes.find((item) => item.modo === modo && item.clase === claseDeNota(par[modo]))
    const tonica = acorde?.tonica ?? par[modo]
    return {
      indice, modo, tonica,
      nombre: nombreAcorde(tonica, modo),
      grado: acorde?.grado ?? '',
      nivel: acorde?.nivel ?? 'fuera',
      // El tritono tiene dos grafías habituales; la selección conserva una
      // escritura coherente y permite consultar la equivalente desde el modal.
      equivalente: indice === 6 ? nombreAcorde(tonica.includes('b') ? par[modo] : modo === 'mayor' ? 'Gb' : 'Eb', modo) : '',
    }
  }))
}
