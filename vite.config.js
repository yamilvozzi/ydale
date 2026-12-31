import { nombreAplicacion, descripcionAplicacion } from './src/marca.js'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'identidad-publica',
      transformIndexHtml(html) {
        return html.replaceAll('__NOMBRE_APP__', nombreAplicacion)
          .replaceAll('__DESCRIPCION_APP__', descripcionAplicacion)
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: {
        name: nombreAplicacion,
        short_name: nombreAplicacion,
        lang: 'es',
        id: '/',
        start_url: '/',
        scope: '/',
        description: descripcionAplicacion,
        theme_color: '#1a1d1c',
        background_color: '#1a1d1c',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'icons/ydale-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/ydale-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/ydale-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/ydale-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precachea todo el bundle de la app (JS, CSS, HTML) para que
        // abra sin conexión una vez visitada al menos una vez.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // El service worker sólo guarda recursos estáticos. Los datos se leen por cuenta.
        importScripts: ['sw-cuentas.js'],
        navigateFallbackDenylist: [/^\/(?:auth|rest|storage)\/v1\//],
      },
    }),
  ],
})
