// Solo se incluye con npm run demo. Cada navegador usa datos ficticios propios.
if (!crypto.randomUUID) {
  crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, marca => {
    const valor = crypto.getRandomValues(new Uint8Array(1))[0] % 16
    return (marca === 'x' ? valor : 8 + valor % 4).toString(16)
  })
}
const claveDemo = 'ydale:auth:v1:https://demo.invalid'
const usuarioDemo = { id: '00000000-0000-4000-8000-000000000001', email: 'demo@example.invalid' }
const datosDemo = JSON.parse(localStorage.getItem('demo:datos') || 'null') || {
  temas: [{
    id: 'demo', updated_at: '2026-01-01T00:00:00Z', nombre: 'Ensayo', artista: 'Demo', letra: 'La prueba', percusion: '',
    estructura: JSON.stringify({ version: 1, bloques: [{
      id: 'verso', tipo: 'verso', letra: 'La prueba', repeticiones: 1,
      anclas: [{ id: 'ancla', posicion: 0, nombre: 'D/F#' }],
    }] }),
    notas: JSON.stringify({ version: 1, texto: '', acordes: [], arpegios: [{ id: 'arp', tonica: 'G', calidad: '7' }] }),
  }],
  escalas: [{ id: 'esc', tema_id: 'demo', tonica: 'D', tipo: 'mayor', orden: 0 }],
  setlists: [{
    id: '00000000-0000-4000-8000-000000000002', title: 'Demo', date: '2026-12-30',
    revision: 1, items: [{ id: 'entrada', song_id: 'demo' }], setlist_songs: [{ count: 1 }],
  }],
  pizarras: [], digitaciones_arpegios: [],
}
datosDemo.digitaciones_bajo4 ??= []
for (const fila of datosDemo.digitaciones_bajo4) {
  fila.instrumento ??= 'bajo4'
  fila.afinacion ??= 'estandar'
}
for (const tema of datosDemo.temas) tema.updated_at ??= '2026-01-01T00:00:00Z'
function guardarDemo(resultado) {
  localStorage.setItem('demo:datos', JSON.stringify(datosDemo))
  return Response.json(resultado)
}

function documentoDemo(recurso, datos) {
  const lista = recurso.endsWith('setlist') ? datosDemo.setlists : datosDemo.pizarras
  const anterior = lista.find(fila => fila.id === datos.p_id)
  if (recurso === 'ydale_get_setlist') {
    if (!anterior) return Response.json(null)
    const items = anterior.items.map(item => {
      const tema = datosDemo.temas.find(t => t.id === item.song_id)
      return { ...item, nombre: tema?.nombre, artista: tema?.artista }
    })
    return Response.json({ ...anterior, items })
  }
  if (datos.p_revision && anterior?.revision !== datos.p_revision) {
    return Response.json({ code: '40001' }, { status: 409 })
  }
  if (recurso === 'ydale_delete_setlist' || recurso === 'ydale_eliminar_pizarra') {
    if (anterior) lista.splice(lista.indexOf(anterior), 1)
    return guardarDemo(datos.p_id)
  }
  const ahora = new Date().toISOString()
  const fila = anterior ?? { id: datos.p_id, created_at: ahora, revision: 0 }
  if (!anterior) lista.push(fila)
  for (const campo of ['title', 'place', 'date', 'items', 'titulo', 'fecha', 'contenido']) {
    if ('p_' + campo in datos) fila[campo] = datos['p_' + campo]
  }
  if (fila.items) fila.setlist_songs = [{ count: fila.items.length }]
  fila.revision++
  fila.updated_at = ahora
  return guardarDemo(fila)
}
function abrirDemo() {
  localStorage.setItem(claveDemo, JSON.stringify({
    access_token: 'demo', refresh_token: 'demo', token_type: 'bearer', expires_at: 4102444800,
    user: { ...usuarioDemo, user_metadata: JSON.parse(localStorage.getItem('demo:perfil') || '{}') },
  }))
}
if (!localStorage.getItem(claveDemo) && !localStorage.getItem('demo:salida')) abrirDemo()
window.addEventListener('DOMContentLoaded', () => {
  const acceso = document.createElement('button')
  acceso.textContent = 'Demo · Volver a entrar / Sign in'
  acceso.style.cssText = 'position:fixed;bottom:4px;left:4px;z-index:1000;background:#214442;color:white;border-radius:6px;padding:6px;font-size:12px'
  acceso.onclick = () => {
    localStorage.removeItem('demo:salida')
    abrirDemo()
    location.assign('/')
  }
  const actualizar = () => { acceso.hidden = !!localStorage.getItem(claveDemo) }
  actualizar()
  document.body.append(acceso)
  new MutationObserver(actualizar).observe(document.querySelector('#root'), { childList: true, subtree: true })
})
const redDemo = window.fetch.bind(window)
window.fetch = async (input, opciones = {}) => {
  const url = new URL(input.url ?? input, location.href)
  if (url.origin !== 'https://demo.invalid') return redDemo(input, opciones)
  const recurso = url.pathname.split('/').at(-1)
  const datos = opciones.body ? JSON.parse(opciones.body) : {}
  const metodo = opciones.method ?? 'GET'
  if (recurso === 'logout') {
    localStorage.setItem('demo:salida', '1')
    return new Response(null, { status: 204 })
  }
  if (recurso === 'user') {
    const previos = JSON.parse(localStorage.getItem('demo:perfil') || '{}')
    const metadatos = { ...previos, ...datos.data }
    if (datos.data) localStorage.setItem('demo:perfil', JSON.stringify(metadatos))
    return Response.json({ ...usuarioDemo, user_metadata: metadatos })
  }
  if (recurso === 'ydale_es_propietario_legado') return Response.json(false)
  if (url.pathname.includes('/rpc/')) return documentoDemo(recurso, datos)
  const filas = datosDemo[recurso]
  if (!Array.isArray(filas)) return Response.json({ message: 'Demo' }, { status: 400 })
  const coincide = fila => [...url.searchParams].every(([k, v]) => !v.startsWith('eq.') || String(fila[k]) === v.slice(3))
  let resultado = filas.filter(coincide)
  if (metodo === 'POST') {
    resultado = [datos].flat().map(item => {
      const fila = filas.find(f => f.id && f.id === item.id) ?? { id: crypto.randomUUID() }
      if (!filas.includes(fila)) filas.push(fila)
      return Object.assign(fila, item)
    })
  }
  if (metodo === 'PATCH') resultado.forEach(fila => Object.assign(fila, datos, recurso === 'temas' ? { updated_at: new Date().toISOString() } : {}))
  if (metodo === 'DELETE') datosDemo[recurso] = filas.filter(fila => !coincide(fila))
  if (metodo !== 'GET') localStorage.setItem('demo:datos', JSON.stringify(datosDemo))
  const unico = new Headers(opciones.headers).get('accept')?.includes('object')
  return Response.json(unico ? resultado[0] ?? null : resultado)
}
