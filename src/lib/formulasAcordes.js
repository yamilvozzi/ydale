import { FORMULAS_ACORDES } from './teoria/formulas.js'
export { FORMULAS_ACORDES }

// Conserva primero el orden de las opciones históricas del buscador.
const HISTORICOS = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', '6', 'm6', 'dim', 'aug']
export const SUFIJOS_ACORDES = [...HISTORICOS, ...Object.keys(FORMULAS_ACORDES).filter(sufijo => !HISTORICOS.includes(sufijo))]
