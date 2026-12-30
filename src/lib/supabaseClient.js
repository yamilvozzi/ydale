import { createClient } from '@supabase/supabase-js'
import { fetchDeCuenta } from './cacheCuenta.js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const claveSesion = `ydale:auth:v1:${url}`

export const autenticacion = url && anonKey ? createClient(url, anonKey, {
  auth: { flowType: 'pkce', storageKey: claveSesion, detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
}).auth : null

export function clienteDeCuenta(usuarioId, accederSesion) {
  const espacio = `ydale:cuenta:v1:${new URL(url).href.replace(/\/$/u, '')}:${usuarioId}`
  return {
    espacio,
    espacioDigitacionesAnterior: `ydale-digitaciones:${url}:cache:${usuarioId}`,
    cliente: createClient(url, anonKey, {
      accessToken: async () => accederSesion().access_token,
      global: { headers: { 'X-Client-Info': 'ydale-v2' }, fetch: fetchDeCuenta({ espacio, accederSesion }) },
    }),
  }
}
