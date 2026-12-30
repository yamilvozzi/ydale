// Compilación aislada. El servidor de prueba solo publica los archivos generados.
import { build, preview } from 'vite'
import { readFile } from 'node:fs/promises'

const outDir = 'node_modules/.cache/ydale-demo'
const simulador = await readFile(new URL('./simulador.js', import.meta.url), 'utf8')
await build({
  mode: 'demo',
  envDir: false,
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://demo.invalid'),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('demo'),
  },
  build: { outDir, emptyOutDir: true },
  plugins: [{
    name: 'datos-de-prueba',
    transformIndexHtml() {
      return [{ tag: 'script', injectTo: 'head-prepend', children: simulador }]
    },
  }],
})
const servidor = await preview({
  build: { outDir },
  preview: { host: '0.0.0.0', port: 4175, strictPort: true },
})
servidor.printUrls()
