import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'
import { PinProvider } from './context/PinContext.jsx'
import PinGate from './components/PinGate.jsx'
import PreferenciasDigitacionesProvider from './context/PreferenciasDigitacionesProvider.jsx'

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
      <PinProvider>
        <PinGate>
          <PreferenciasDigitacionesProvider>
            <App />
          </PreferenciasDigitacionesProvider>
        </PinGate>
      </PinProvider>
    </BrowserRouter>
  </StrictMode>,
)
