import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  // Falla rápido y claro en vez de un error críptico de red más adelante.
  console.error(
    'Faltan VITE_SUPABASE_URL y/o VITE_SUPABASE_ANON_KEY. Revisá tu archivo .env'
  )
}

export const supabase = createClient(url, anonKey)

// La sesión personal no cambia el rol con el que el resto de YDALE accede a sus datos.
export const espacioDigitaciones = `ydale-digitaciones:${url}`
export const supabaseDigitaciones = createClient(url, anonKey, {
  auth: { storageKey: `${espacioDigitaciones}:sesion`, detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
})
