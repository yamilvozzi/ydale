import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'
import Acceso from './components/Acceso.jsx'
import PreferenciasDigitacionesProvider from './context/PreferenciasDigitacionesProvider.jsx'

// La hoja compilada ya está disponible al ejecutar el módulo.
document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).backgroundColor

registerSW({
  immediate: true,
  onRegisteredSW(_url, registro) {
    if (!registro) return
    let ultimaComprobacion = Date.now()
    // La PWA instalada puede volver del fondo sin navegar ni recargar.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || registro.installing ||
          Date.now() - ultimaComprobacion < 60_000) return
      ultimaComprobacion = Date.now()
      registro.update().catch(() => {})
    })
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Acceso>
        <PreferenciasDigitacionesProvider>
          <App />
        </PreferenciasDigitacionesProvider>
      </Acceso>
    </BrowserRouter>
  </StrictMode>,
)
