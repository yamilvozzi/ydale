import { tr } from '../i18n/index.js'
import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MINIMO_CONTRASENA, validarAcceso } from '../lib/accesoCorreo'
import Logo from './Logo'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter'
export const botonAcceso = `min-h-12 w-full rounded-lg bg-teal px-4 text-sm text-butter transition-colors hover:bg-green disabled:opacity-55 ${foco}`
const enlace = `inline-flex min-h-11 items-center rounded-sm text-sm text-butter underline decoration-butter-muted underline-offset-4 hover:decoration-butter disabled:opacity-55 ${foco}`
const campo = 'campo-control min-h-12 w-full px-3.5 text-base transition-colors placeholder:text-butter-muted focus:border-butter focus:outline-hidden aria-invalid:border-nota-tonica'

const titulos = {
  entrar: 'Iniciar sesión',
  registro: 'Crear cuenta',
  recuperar: 'Recuperar contraseña',
  reenviar: 'Confirmar correo',
  nueva: 'Elegí una contraseña nueva',
}
const acciones = {
  entrar: 'Entrar',
  registro: 'Crear cuenta',
  recuperar: 'Enviar enlace',
  reenviar: 'Reenviar confirmación',
  nueva: 'Guardar contraseña',
}

export function CargaAcceso({ mensaje }) {
  return <main className="grid min-h-dvh place-items-center px-5 py-6">
    <div role="status">
      <span className="sr-only">{mensaje}</span>
      <svg className="pentagrama-carga" viewBox="0 0 200 96" aria-hidden="true">
        <g className="ondas-carga" fill="none" stroke="currentColor" strokeWidth="1">
          {[34, 42, 50, 58, 66].map(y => (
            <path key={y} d={`M0 ${y} c33.33 6 66.67 6 100 0 s66.67 -6 100 0 s66.67 6 100 0 s66.67 -6 100 0`} />
          ))}
        </g>
        {[58, 46, 50].map((y, i) => (
          <g key={y} transform={`translate(${50 * (i + 1)} ${y})`}>
            <g className="nota-carga" style={{ '--fase': `${-i * 1.5}s`, '--altura': `${(1 - i) * 4.5}px` }}>
              <ellipse rx="5.8" ry="3.8" transform="rotate(-24)" fill="currentColor" />
              <path d="M4.6 -1.8V-26" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  </main>
}

export default function PantallaAcceso({ children }) {
  return <main className="grid min-h-dvh place-items-center px-5 py-6 sm:px-8 sm:py-10">
    <div className="grid w-full max-w-md gap-5 md:max-w-[59rem] md:grid-cols-[0.93fr_1.07fr] md:gap-0 md:overflow-hidden md:rounded-3xl md:border md:border-borde md:bg-superficie">
      <div className="grid place-items-center min-w-0 md:border-r md:border-borde md:bg-linear-to-br md:from-fondo md:to-green/30 md:px-8">
        <Logo />
      </div>
      <section aria-label={tr('Acceso a {{aplicacion}}')} className="min-w-0 md:p-9 lg:p-12">
        {children}
      </section>
    </div>
  </main>
}

export function MensajeAcceso({ aviso }) {
  if (!aviso) return null
  return <p role={aviso.error ? 'alert' : 'status'}
    className={`break-words rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${aviso.error ? 'border-nota-tonica/55 bg-nota-tonica/8 text-butter' : 'border-borde bg-green/30 text-butter'}`}>
    {aviso.mensaje}
  </p>
}

export function FormularioAcceso({ modo, cambiarModo, enviar, google, ocupado, aviso, cancelar }) {
  const [correo, setCorreo] = useState('')
  const [visible, setVisible] = useState(false)
  const [invalido, setInvalido] = useState(null)
  const titulo = useRef(null)
  const visitado = useRef(false)
  const form = useRef(null)
  const usaContrasena = ['entrar', 'registro', 'nueva'].includes(modo)
  const nueva = ['registro', 'nueva'].includes(modo)

  useEffect(() => {
    if (visitado.current) titulo.current.focus()
    visitado.current = true
  }, [modo])

  function elegirModo(destino) {
    setVisible(false)
    setInvalido(null)
    cambiarModo(destino)
  }

  function manejarEnvio(evento) {
    evento.preventDefault()
    if (ocupado) return
    const valores = new FormData(evento.currentTarget)
    const datos = { email: correo.trim(), password: valores.get('password') ?? '' }
    const problema = validarAcceso(modo, datos)
    setInvalido(problema)
    if (problema) form.current.elements.namedItem(problema.campo)?.focus()
    else enviar(datos)
  }

  return <div className="grid gap-4">
    <h1 ref={titulo} tabIndex={-1} className="text-[1.75rem] leading-tight tracking-tight text-butter focus:outline-hidden md:text-3xl">{tr(titulos[modo])}</h1>
    {modo === 'entrar' && <>
      <button type="button" onClick={google} disabled={Boolean(ocupado)}
        className={`inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[#8e918f] bg-[#131314] px-3 text-sm text-[#e3e3e3] transition-colors hover:bg-[#242424] disabled:opacity-55 ${foco}`}>
        {ocupado === 'google' ? <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
          : <img src={`${import.meta.env.BASE_URL}icons/google-g.svg`} alt="" width="20" height="20" />}
        {ocupado === 'google' ? tr('Abriendo Google…') : tr('Continuar con Google')}
      </button>
      <div className="flex items-center gap-3 text-xs text-butter-muted before:h-px before:flex-1 before:bg-borde after:h-px after:flex-1 after:bg-borde">
        {tr('o con tu correo')}
      </div>
    </>}
    {modo === 'recuperar' && <p className="text-sm leading-relaxed text-butter-muted">{tr('Te enviaremos un enlace para elegir otra contraseña.')}</p>}
    {modo === 'reenviar' && <p className="text-sm leading-relaxed text-butter-muted">{tr('Pedí otro enlace para confirmar tu correo.')}</p>}
    <form ref={form} key={modo} noValidate onSubmit={manejarEnvio} className="grid gap-3.5" aria-busy={Boolean(ocupado)}>
      {modo !== 'nueva' && <div className="grid gap-1.5">
        <label htmlFor="acceso-email" className="text-sm">{tr('Correo electrónico')}</label>
        <input id="acceso-email" name="email" type="email" autoComplete={modo === 'entrar' ? 'username' : 'email'} autoCapitalize="none"
          spellCheck={false} required value={correo} onChange={e => { setCorreo(e.target.value); if (invalido?.campo === 'email') setInvalido(null) }}
          className={campo} disabled={Boolean(ocupado)} aria-invalid={invalido?.campo === 'email'} aria-describedby={invalido?.campo === 'email' ? 'acceso-validacion' : undefined} />
      </div>}
      {usaContrasena && <div className="grid gap-1.5">
        <label htmlFor="acceso-password" className="text-sm">{modo === 'nueva' ? tr('Contraseña nueva') : tr('Contraseña')}</label>
        <div className="relative">
          <input id="acceso-password" name="password" type={visible ? 'text' : 'password'} required autoCapitalize="none" spellCheck={false}
            autoComplete={nueva ? 'new-password' : 'current-password'} disabled={Boolean(ocupado)} className={`${campo} pe-13`}
            onChange={() => { if (invalido?.campo === 'password') setInvalido(null) }}
            aria-invalid={invalido?.campo === 'password'}
            aria-describedby={invalido?.campo === 'password' ? 'acceso-validacion' : nueva ? 'acceso-password-ayuda' : undefined} />
          <button type="button" onClick={() => setVisible(valor => !valor)} disabled={Boolean(ocupado)}
            aria-label={visible ? tr('Ocultar contraseña') : tr('Mostrar contraseña')} className={`absolute end-0.5 top-0.5 grid size-11 place-items-center rounded-lg text-butter-muted hover:text-butter ${foco}`}>
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        {nueva && <p id="acceso-password-ayuda" className="text-xs text-butter-muted">{tr('Al menos')} {MINIMO_CONTRASENA} {tr('caracteres.')}</p>}
      </div>}
      {invalido && <p id="acceso-validacion" role="alert" className="text-sm text-butter">{invalido.mensaje}</p>}
      <MensajeAcceso aviso={aviso} />
      {modo === 'entrar' && <div className="-my-1 flex justify-end">
        <button type="button" className={enlace} disabled={Boolean(ocupado)} onClick={() => elegirModo('recuperar')}>{tr('Olvidé mi contraseña')}</button>
      </div>}
      <button type="submit" className={`${botonAcceso} inline-flex items-center justify-center gap-2`} disabled={Boolean(ocupado)}>
        {ocupado === 'formulario' && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
        {ocupado === 'formulario' ? tr('Procesando…') : tr(acciones[modo])}
      </button>
    </form>
    {modo === 'entrar'
      ? <div className="flex flex-wrap items-center justify-center gap-x-2 border-t border-borde pt-1">
        <span className="text-sm text-butter-muted">{tr('¿Todavía no tenés cuenta?')}</span>
        <button type="button" className={enlace} disabled={Boolean(ocupado)} onClick={() => elegirModo('registro')}>{tr('Crear cuenta')}</button>
      </div>
      : <div className="flex justify-center gap-x-3">
        <button type="button" className={modo === 'nueva' ? 'boton-secundario min-h-11 px-3 text-sm' : enlace} disabled={Boolean(ocupado)}
          onClick={modo === 'nueva' ? cancelar : () => elegirModo('entrar')}>{modo === 'nueva' ? tr('Cancelar') : tr('Volver al acceso')}</button>
        {modo === 'registro' && aviso && !aviso.error && <button type="button" className={enlace}
          disabled={Boolean(ocupado)} onClick={() => elegirModo('reenviar')}>{tr('Reenviar confirmación')}</button>}
      </div>}
    {modo === 'entrar' && aviso?.reenviar && <button type="button" className={`${enlace} justify-self-center`}
      disabled={Boolean(ocupado)} onClick={() => elegirModo('reenviar')}>{tr('Reenviar confirmación')}</button>}
  </div>
}
