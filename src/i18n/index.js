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

export const idiomas = { es: 'Español', en: 'English' }
export const idiomaValido = valor => Object.hasOwn(idiomas, valor) ? valor : 'es'
let inicial = 'es'
try { inicial = idiomaValido(localStorage.getItem('ydale:idioma-acceso')) } catch { /* Sin almacenamiento */ }

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: { ...interfazEs, ...musicaEs, ...accesoEs, ...mensajesEs } },
    en: { translation: { ...interfazEn, ...musicaEn, ...accesoEn, ...mensajesEn } },
  },
  lng: inicial, fallbackLng: 'es', initAsync: false,
  keySeparator: false, nsSeparator: false,
  interpolation: { escapeValue: false, skipOnVariables: true },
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
