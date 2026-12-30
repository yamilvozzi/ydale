import { tr } from '../i18n/index.js'
export const MINIMO_CONTRASENA = 8

export function validarAcceso(modo, { email, password }) {
  if (modo !== 'nueva' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    return { campo: 'email', mensaje: tr('Ingresá un correo electrónico válido.') }
  }
  if (modo === 'entrar' && !password) return { campo: 'password', mensaje: tr('Ingresá tu contraseña.') }
  if (['registro', 'nueva'].includes(modo) && [...password].length < MINIMO_CONTRASENA) {
    return { campo: 'password', mensaje: tr('La contraseña debe tener al menos {{v0}} caracteres.', { v0: MINIMO_CONTRASENA }) }
  }
  return null
}

export function leerEnlaceAcceso(busqueda, fragmento = '') {
  const parametros = new URLSearchParams(busqueda)
  const parametrosFragmento = new URLSearchParams(fragmento.replace(/^#/u, ''))
  const error = parametros.get('error') ?? parametrosFragmento.get('error')
  if (error) return null
  const correo = parametrosFragmento.has('token_hash') ? parametrosFragmento : parametros
  const tokenHash = correo.get('token_hash')
  const tipo = correo.get('type')
  if (tokenHash && ['signup', 'email', 'recovery'].includes(tipo)) return { tokenHash, tipo }
  const codigo = parametros.get('code')
  return codigo ? { codigo } : null
}

export function idSesionAcceso(sesion) {
  try {
    const payload = sesion.access_token.split('.')[1].replace(/-/gu, '+').replace(/_/gu, '/')
    return JSON.parse(atob(payload)).session_id ?? null
  } catch { return null }
}
