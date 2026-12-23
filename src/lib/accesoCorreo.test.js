import assert from 'node:assert/strict'
import { test } from 'node:test'
import { idSesionAcceso, leerEnlaceAcceso, validarAcceso } from './accesoCorreo.js'

test('distingue el callback PKCE de los enlaces explícitos de confirmación y recuperación', () => {
  assert.deepEqual(leerEnlaceAcceso('?code=pkce'), { codigo: 'pkce' })
  assert.deepEqual(leerEnlaceAcceso('', '#token_hash=hash&type=recovery'), { tokenHash: 'hash', tipo: 'recovery' })
  assert.deepEqual(leerEnlaceAcceso('?token_hash=hash&type=email'), { tokenHash: 'hash', tipo: 'email' })
  assert.equal(leerEnlaceAcceso('?token_hash=hash&type=invite'), null)
  assert.equal(leerEnlaceAcceso('?code=pkce', '#error=access_denied'), null)
  assert.equal(leerEnlaceAcceso('?type=recovery&access_token=secreto'), null)
})

test('el mínimo de contraseña sólo se controla al registrar o restablecer', () => {
  assert.equal(validarAcceso('entrar', { email: 'a@example.com', password: 'vieja' }), null)
  assert.equal(validarAcceso('entrar', { email: 'mal-formado', password: 'correcta' }).campo, 'email')
  assert.equal(validarAcceso('registro', { email: 'a@example.com', password: 'corta' }).campo, 'password')
  assert.equal(validarAcceso('nueva', { password: 'distinta' }), null)
  assert.equal(validarAcceso('recuperar', { email: 'a@example.net' }), null)
})

test('la pantalla de recuperación se correlaciona con una sesión y no por correo', () => {
  const token = payload => ({ access_token: `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.x` })
  assert.equal(idSesionAcceso(token({ sub: 'persona', session_id: 'sesion-1' })), 'sesion-1')
  assert.equal(idSesionAcceso(token({ sub: 'persona', session_id: 'sesion-2' })), 'sesion-2')
  assert.equal(idSesionAcceso({ access_token: 'no es un token' }), null)
})
