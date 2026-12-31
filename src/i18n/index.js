import { nombreAplicacion } from '../marca.js'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import interfazEs from './es/interfaz.json' with { type: 'json' }
import musicaEs from './es/musica.json' with { type: 'json' }
import accesoEs from './es/acceso.json' with { type: 'json' }
import mensajesEs from './es/mensajes.json' with { type: 'json' }
import interfazEn from './en/interfaz.json' with { type: 'json' }
import musicaEn from './en/musica.json' with { type: 'json' }
import accesoEn from './en/acceso.json' with { type: 'json' }
import mensajesEn from './en/mensajes.json' with { type: 'json' }
import interfazPtBR from './pt-BR/interfaz.json' with { type: 'json' }
import musicaPtBR from './pt-BR/musica.json' with { type: 'json' }
import accesoPtBR from './pt-BR/acceso.json' with { type: 'json' }
import mensajesPtBR from './pt-BR/mensajes.json' with { type: 'json' }
import interfazFr from './fr/interfaz.json' with { type: 'json' }
import musicaFr from './fr/musica.json' with { type: 'json' }
import accesoFr from './fr/acceso.json' with { type: 'json' }
import mensajesFr from './fr/mensajes.json' with { type: 'json' }
import interfazIt from './it-IT/interfaz.json' with { type: 'json' }
import musicaIt from './it-IT/musica.json' with { type: 'json' }
import accesoIt from './it-IT/acceso.json' with { type: 'json' }
import mensajesIt from './it-IT/mensajes.json' with { type: 'json' }

export const idiomas = { es: 'Español', en: 'English', 'pt-BR': 'Português (Brasil)', fr: 'Français', 'it-IT': 'Italiano' }
export const idiomaValido = valor => Object.hasOwn(idiomas, valor) ? valor : 'es'
let inicial = 'es'
try { inicial = idiomaValido(localStorage.getItem('ydale:idioma-acceso')) } catch { /* Sin almacenamiento */ }

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: { ...interfazEs, ...musicaEs, ...accesoEs, ...mensajesEs } },
    en: { translation: { ...interfazEn, ...musicaEn, ...accesoEn, ...mensajesEn } },
    'pt-BR': { translation: { ...interfazPtBR, ...musicaPtBR, ...accesoPtBR, ...mensajesPtBR } },
    fr: { translation: { ...interfazFr, ...musicaFr, ...accesoFr, ...mensajesFr } },
    'it-IT': { translation: { ...interfazIt, ...musicaIt, ...accesoIt, ...mensajesIt } },
  },
  lng: inicial, fallbackLng: 'es', initAsync: false,
  keySeparator: false, nsSeparator: false,
  interpolation: { defaultVariables: { aplicacion: nombreAplicacion }, escapeValue: false, skipOnVariables: true },
})
export const tr = (clave, valores) => i18n.t(clave, valores)
export const idioma = () => i18n.language
export const region = () => idioma() === 'es' ? 'es-AR' : idioma()
export function elegirIdioma(valor) {
  const codigo = idiomaValido(valor)
  if (idioma() !== codigo) i18n.changeLanguage(codigo)
  if (typeof document !== 'undefined') document.documentElement.lang = codigo
  try { localStorage.setItem('ydale:idioma-acceso', codigo) } catch { /* Solo en memoria */ }
}
if (typeof document !== 'undefined') document.documentElement.lang = inicial
