import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const base = new URL('../../supabase/', import.meta.url)
const leer = archivo => readFile(new URL(archivo, base), 'utf8')
const anteriores = await Promise.all([
  '202610260001_esquema_base', '202610270001_setlists', '202611110001_pizarras', '202612220001_digitaciones_arpegios',
].map(version => leer(`migrations/${version}.sql`)))
const migracion = await leer('migrations/202612220002_multiusuario.sql')
const inventario = await leer('operaciones/inventario.sql')
const catalogo = await leer('operaciones/catalogo-legado.sql')
const pausarLegado = await leer('operaciones/pausar-legado.sql')
const reanudarLegado = await leer('operaciones/reanudar-legado.sql')
const verificarAsignacion = (await leer('operaciones/verificar-asignacion.psql'))
  .replace(/^\\set ON_ERROR_STOP on\r?\n/m, '')
  .replace(/^\\gset\r?$/m, ';')
const propietario = '10000000-0000-4000-8000-000000000001'
const invitado = '10000000-0000-4000-8000-000000000002'
const cancion = '20000000-0000-4000-8000-000000000001'
const pizarra = '20000000-0000-4000-8000-000000000002'
const setlist = '20000000-0000-4000-8000-000000000003'
const entrada = '20000000-0000-4000-8000-000000000004'
const otroSetlist = '20000000-0000-4000-8000-000000000005'
const otraEntrada = '20000000-0000-4000-8000-000000000006'
const otraPizarra = '20000000-0000-4000-8000-000000000007'
const contenido = '{"version":1,"elementos":[]}'

async function preparar(db) {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create schema supabase_migrations;
    create table supabase_migrations.schema_migrations (version text, name text, statements text[]);
    grant usage on schema auth, storage to anon, authenticated;
    create table auth.users (id uuid primary key, email_confirmed_at timestamptz,
      is_anonymous boolean not null default false, deleted_at timestamptz);
    create table auth.identities (user_id uuid, provider text, provider_id text, identity_data jsonb);
    create function auth.uid() returns uuid language sql stable
      as 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
    create table storage.buckets (id text primary key, public boolean);
    create table storage.objects (id uuid primary key default gen_random_uuid(),
      bucket_id text references storage.buckets(id), name text, metadata jsonb);
    alter table storage.objects enable row level security;
    grant select, insert, update, delete on storage.objects to anon, authenticated;
    insert into auth.users (id, email_confirmed_at) values ('${propietario}', now()), ('${invitado}', now());
    insert into auth.identities values ('${propietario}', 'google', '30303',
      '{"email":"dueño@example.invalid","email_verified":true}');
  `)
  for (const sql of anteriores) await db.exec(sql)
}

test('la base vacía se instala sin dueño histórico ni datos iniciales', async () => {
  const db = new PGlite()
  try {
    await preparar(db)
    await db.exec(migracion)
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${invitado}', false)`)
    assert.deepEqual((await db.query('select * from public.temas')).rows, [])
    assert.deepEqual((await db.query('select public.ydale_es_propietario_legado() as dueño')).rows, [{ dueño: false }])
  } finally {
    await db.close()
  }
})

test('la asignación conserva el inventario, falla sin identidad válida y aísla tablas, RPC y Storage', async () => {
  const db = new PGlite()
  try {
    await preparar(db)
    await db.exec(`
      insert into public.temas (id, nombre, letra, estructura, notas, updated_at)
        values ('${cancion}', 'Tema original', 'Letra', '{"bloques":[]}', '{"acordes":[]}', '2023-10-15T20:00:00Z');
      insert into public.escalas (tema_id, tonica, tipo, orden) values ('${cancion}', 'E', 'menor', 3);
      insert into public.imagenes_escala (tema_id, storage_path) values ('${cancion}', 'escala.png');
      insert into storage.buckets values ('escalas', false);
      insert into storage.objects (bucket_id, name, metadata) values ('escalas', 'escala.png', '{"size":81,"mimetype":"image/png"}');
      insert into public.pizarras (id, titulo, contenido, revision) values ('${pizarra}', 'Pizarra original', '${contenido}', 5);
      insert into public.setlists (id, title, date, revision) values ('${setlist}', 'Show', '2026-02-08', 7);
      insert into public.setlist_songs (id, setlist_id, song_id, position) values ('${entrada}', '${setlist}', '${cancion}', 0);
      insert into public.digitaciones_arpegios (usuario_id, calidad, patron, digitacion)
        values ('${propietario}', '7', 5, '[[12],[10,13],[10],[9,12],[11,13],[12]]');
    `)
    assert.ok((await db.exec(catalogo)).some(resultado => resultado.rows.length > 0))
    const antes = (await db.exec(inventario)).flatMap(resultado => resultado.rows)
    await db.exec(pausarLegado)
    await db.exec('set role anon')
    assert.deepEqual((await db.query('select id from public.temas')).rows, [])
    await assert.rejects(db.query('select public.ydale_eliminar_pizarra($1, 5)', [pizarra]), { code: '42501' })
    await assert.rejects(db.query("insert into storage.objects (bucket_id, name) values ('escalas','fuera-de-ventana.png')"), { code: '42501' })
    await db.exec('reset role')
    assert.deepEqual((await db.exec(inventario)).flatMap(resultado => resultado.rows), antes)
    await db.exec(reanudarLegado)
    await db.exec('set role anon')
    assert.deepEqual((await db.query('select id from public.temas')).rows, [{ id: cancion }])
    await db.exec('reset role')
    await db.exec(pausarLegado)
    await assert.rejects(db.exec(migracion), /Falta verificar/)
    await db.exec('rollback')
    await db.exec(`
      select set_config('ydale.propietario_uuid','${propietario}',false);
      select set_config('ydale.google_sub','equivocado',false);
      select set_config('ydale.google_correo','DUEÑO@example.invalid',false);
    `)
    await assert.rejects(db.exec(migracion), /Falta verificar/)
    await db.exec("rollback; select set_config('ydale.google_sub','30303',false); update storage.buckets set public=true;")
    await assert.rejects(db.exec(migracion), /bucket escalas como privado/)
    await db.exec('rollback; update storage.buckets set public=false;')
    await db.exec(migracion)
    assert.deepEqual((await db.exec(inventario)).flatMap(resultado => resultado.rows), antes)
    const verificacion = await db.exec(verificarAsignacion.replace(":'ydale_uuid'", `'${propietario}'`))
    assert.ok(verificacion.some(resultado => resultado.rows.some(fila => fila.resultado?.includes('verificados'))))
    await assert.rejects(db.exec(reanudarLegado), /No reabrir el acceso anterior/)
    await db.exec('rollback')

    const consultar = (sql, params) => db.query(sql, params).then(r => r.rows)
    const identificar = id => consultar("select set_config('request.jwt.claim.sub',$1,false)", [id])
    const leerSetlist = () => consultar('select public.ydale_get_setlist($1) as evento', [setlist])
    const recuperar = () => consultar('select public.ydale_recuperar_borrador($1, $2) as copia',
      [`{ "version": 1, "elementos": [], "proyecto": {"id":"${pizarra}"} }`, contenido])

    await db.exec('set role anon')
    await assert.rejects(consultar('select * from public.temas'), { code: '42501' })
    await assert.rejects(leerSetlist(), { code: '42501' })
    await assert.rejects(consultar('select public.ydale_crear_pizarra($1, $2, null, $3)', [pizarra, 'Ajena', contenido]), { code: '42501' })
    assert.deepEqual(await consultar('select * from storage.objects'), [])

    await db.exec('set role authenticated')
    await identificar(invitado)
    for (const tabla of ['temas', 'escalas', 'pizarras', 'setlists', 'setlist_songs', 'imagenes_escala', 'digitaciones_arpegios']) {
      assert.deepEqual(await consultar(`select * from public.${tabla}`), [])
    }
    assert.deepEqual(await leerSetlist(), [{ evento: null }])
    await assert.rejects(recuperar(), { code: '42501' })
    await assert.rejects(consultar('select public.ydale_actualizar_pizarra($1, 5, $2)', [pizarra, contenido]), { code: '40001' })
    await assert.rejects(consultar('select public.ydale_eliminar_pizarra($1, 5)', [pizarra]), { code: '40001' })
    await assert.rejects(consultar('select public.ydale_delete_setlist($1, 7)', [setlist]), { code: '40001' })
    await assert.rejects(consultar(`select public.ydale_save_setlist($1, null, 'Ajeno', current_date, null, $2)`,
      [otroSetlist, JSON.stringify([{ id: otraEntrada, song_id: cancion }])]), { code: '23503' })
    await assert.rejects(consultar("insert into public.escalas (tema_id, tonica, tipo) values ($1,'A','menor')", [cancion]), { code: '23503' })
    assert.deepEqual(await consultar("update public.temas set nombre='Ajeno' where id=$1 returning id", [cancion]), [])
    assert.deepEqual(await consultar('delete from public.temas where id = $1 returning id', [cancion]), [])
    assert.deepEqual(await consultar('select * from storage.objects'), [])
    await assert.rejects(consultar("insert into public.temas (usuario_id,nombre) values ($1,'Ajeno')", [propietario]), { code: '42501' })
    const [nuevo] = await consultar("insert into public.temas (nombre) values ('Propio') returning id,usuario_id")
    assert.equal(nuevo.usuario_id, invitado)
    const [escala] = await consultar("insert into public.escalas (tema_id,tonica,tipo) values ($1,'A','menor') returning id", [nuevo.id])
    assert.deepEqual(await consultar(`
      insert into public.escalas (id,tema_id,tonica,tipo,orden) values ($1,$2,'A','menor',2)
      on conflict (id) do update set id=excluded.id,tema_id=excluded.tema_id,tonica=excluded.tonica,tipo=excluded.tipo,orden=excluded.orden
      returning orden`, [escala.id, nuevo.id]), [{ orden: 2 }])
    assert.deepEqual(await consultar("update public.temas set nombre='Propio editado' where id=$1 returning nombre", [nuevo.id]),
      [{ nombre: 'Propio editado' }])
    const [{ privada }] = await consultar('select public.ydale_crear_pizarra($1, $2, null, $3) as privada',
      [otraPizarra, 'Pizarra de invitado', contenido])
    assert.equal(privada.revision, 1)
    const [{ creado }] = await consultar(`
      select public.ydale_save_setlist($1, null, 'Show propio', current_date, null, $2) as creado`,
    [otroSetlist, JSON.stringify([{ id: otraEntrada, song_id: nuevo.id }])])
    assert.equal(creado.revision, 1)
    await consultar(`insert into public.digitaciones_arpegios (calidad,patron,digitacion)
      values ('7',5,'[[12],[10,13],[10],[9,12],[11,13],[12]]')`)

    await identificar(propietario)
    assert.deepEqual(await consultar('select id from public.temas where id = $1', [nuevo.id]), [])
    assert.deepEqual(await consultar('select public.ydale_get_setlist($1) as evento', [otroSetlist]), [{ evento: null }])
    await assert.rejects(consultar('select public.ydale_eliminar_pizarra($1, 1)', [otraPizarra]), { code: '40001' })
    await assert.rejects(consultar('select public.ydale_delete_setlist($1, 1)', [otroSetlist]), { code: '40001' })
    assert.deepEqual(await consultar('delete from public.digitaciones_arpegios where usuario_id=$1 returning usuario_id', [invitado]), [])
    const [{ evento }] = await leerSetlist()
    assert.equal(evento.items[0].id, entrada)
    assert.equal(evento.items[0].nombre, 'Tema original')
    const [{ cambiado }] = await consultar(`
      select public.ydale_save_setlist($1, 7, 'Show editado', current_date, null, $2) as cambiado`,
    [setlist, JSON.stringify([{ id: cancion, song_id: cancion }, { id: entrada, song_id: cancion }])])
    assert.equal(cambiado.revision, 8)
    assert.deepEqual((await leerSetlist())[0].evento.items.map(item => item.id), [cancion, entrada])
    const [{ renombrada }] = await consultar(
      'select public.ydale_actualizar_pizarra($1, 5, null, $2, null) as renombrada', [pizarra, 'Nuevo título'])
    assert.equal(renombrada.revision, 6)
    assert.equal(renombrada.titulo, 'Nuevo título')
    const copia = await recuperar()
    assert.ok(copia[0].copia.pizarra_id)
    assert.deepEqual(await recuperar(), copia)
    assert.equal((await consultar('select name from storage.objects'))[0].name, 'escala.png')
    await assert.rejects(consultar("insert into storage.objects (bucket_id,name) values ('escalas','otra.png')"), { code: '42501' })
    await assert.rejects(consultar('update public.temas set usuario_id=$1 where id=$2', [invitado, cancion]), { code: '42501' })

    await identificar(invitado)
    assert.deepEqual(await consultar('select public.ydale_eliminar_pizarra($1, 1) as id', [otraPizarra]), [{ id: otraPizarra }])
    assert.deepEqual(await consultar('select public.ydale_delete_setlist($1, 1) as id', [otroSetlist]), [{ id: otroSetlist }])
    assert.deepEqual(await consultar('delete from public.temas where id=$1 returning id', [nuevo.id]), [{ id: nuevo.id }])
    assert.deepEqual(await consultar('select id from public.escalas'), [])
    assert.deepEqual(await consultar('delete from public.digitaciones_arpegios returning usuario_id'), [{ usuario_id: invitado }])
    await identificar(propietario)
    assert.deepEqual(await consultar('select id from public.temas'), [{ id: cancion }])
    assert.deepEqual(await consultar('select usuario_id from public.digitaciones_arpegios'), [{ usuario_id: propietario }])
  } finally {
    await db.close()
  }
})

test('4A, 4B, 5 y 5B preservan v1, bloquean escrituras incompatibles y aíslan los bajos por cuenta', async () => {
  const db = new PGlite()
  try {
    await preparar(db)
    await db.exec(migracion)
    const sesion = id => db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false)`)
    await sesion(propietario)
    await db.exec(`insert into public.temas (id,nombre,notas) values ('${cancion}','Ensayo','texto original');
      insert into public.escalas (tema_id,tonica,tipo) values ('${cancion}','C','mayor');
      select public.ydale_crear_pizarra('${pizarra}','Original',null,'${contenido}');
      reset role;`)
    await db.exec(await leer('migrations/202612300001_bajo4.sql'))
    await sesion(propietario)
    const consulta = async sql => (await db.query(sql)).rows
    assert.deepEqual(await consulta('select notas,arreglo_v2 from public.temas'), [{ notas: 'texto original', arreglo_v2: null }])
    await db.exec(`select set_config('request.headers','{"x-client-info":"ydale-v2"}',false);
      update public.temas set arreglo_v2='{"version":2,"texto":"texto original","acordes":[]}';
      insert into public.escalas (tema_id,tonica,tipo,contexto) values ('${cancion}','D','menor','{"instrumento":"bajo4","afinacion":"estandar"}');
      select public.ydale_actualizar_pizarra('${pizarra}',1,'{"version":2,"elementos":[]}');
      insert into public.digitaciones_bajo4(usuario_id,calidad,patron,digitacion) values ('${propietario}','',1,'[[0,3],[3],[2],[0]]');`)
    assert.equal((await consulta('select * from public.escalas')).length, 2)
    assert.equal((await consulta('select contenido from public.pizarras'))[0].contenido.version, 2)
    await assert.rejects(db.exec("update public.digitaciones_bajo4 set digitacion='[[],[],[]]'"), { code: '23514' })
    const cuatro = await consulta('select * from public.digitaciones_bajo4')
    await db.exec('reset role')
    await db.exec(await leer('migrations/202612300002_bajo5.sql'))
    await sesion(propietario)
    assert.deepEqual(await consulta('select * from public.digitaciones_bajo4'), cuatro)
    await db.exec(`insert into public.escalas (tema_id,tonica,tipo,contexto) values ('${cancion}','B','mayor','{"instrumento":"bajo5","afinacion":"estandar"}');
      insert into public.digitaciones_bajo4(usuario_id,instrumento,calidad,patron,digitacion)
      values ('${propietario}','bajo5','',1,'[[1],[0,3],[3],[2],[0]]')`)
    const cinco = "public.digitaciones_bajo4 where instrumento='bajo5'"
    assert.equal((await consulta('select digitacion from ' + cinco))[0].digitacion.length, 5)
    await assert.rejects(db.exec("update public.digitaciones_bajo4 set digitacion='[[1],[],[],[]]' where instrumento='bajo5'"), { code: '23514' })
    await assert.rejects(db.exec("update public.digitaciones_bajo4 set digitacion='[[1],[],[],[],[]]' where instrumento='bajo4'"), { code: '23514' })
    await db.exec("update public.digitaciones_bajo4 set digitacion='[[1,5],[3],[3],[2],[0]]' where instrumento='bajo5'")
    assert.deepEqual(await consulta("select * from public.digitaciones_bajo4 where instrumento='bajo4'"), cuatro)
    assert.equal((await consulta("select contexto from public.escalas where contexto->>'instrumento'='bajo5'")).length, 1)
    const previas = await consulta('select * from public.escalas order by id')
    await db.exec('reset role')
    await db.exec(await leer('migrations/202612300003_trompeta.sql'))
    await sesion(propietario)
    assert.deepEqual(await consulta('select * from public.escalas order by id'), previas)
    const agregar = afinacion => db.exec(`insert into public.escalas (tema_id,tonica,tipo,contexto)
      values ('${cancion}','Bb','mayor','{"instrumento":"trompetaBb","afinacion":"${afinacion}"}')`)
    await agregar('Bb')
    await assert.rejects(agregar('C'), { code: '23514' })
    await assert.rejects(db.exec("update public.escalas set tonica='Bb' where contexto is null"), { code: '23514' })
    await assert.rejects(db.exec("update public.escalas set tonica='Bb' where contexto->>'instrumento'='bajo4'"), { code: '23514' })
    assert.deepEqual(await consulta("select tonica from public.escalas where contexto->>'instrumento'='trompetaBb'"), [{ tonica: 'Bb' }])
    await assert.rejects(db.exec("update public.escalas set contexto=null where contexto is not null"), { code: '23514' })
    await db.exec('reset role')
    await db.exec(await leer('migrations/202612300004_saxo_tenor.sql'))
    await sesion(propietario)
    const cliente = version => db.exec(`select set_config('request.headers','{"x-client-info":"ydale-v${version}"}',false)`)
    const contexto = '{"instrumento":"saxoTenorBb","afinacion":"Bb"}'
    await cliente(3)
    await db.exec(`insert into public.escalas (tema_id,tonica,tipo,contexto) values ('${cancion}','Bb','mayor','${contexto}');
      update public.temas set arreglo_v2='{"version":2,"texto":"texto original","acordes":[{"nombre":"C","contexto":${contexto}}]}';
      select public.ydale_actualizar_pizarra('${pizarra}',2,'{"version":2,"elementos":[{"tipo":"acorde","datos":{"contexto":${contexto}}}]}');`)
    await cliente(2)
    for (const sql of [
      `update public.temas set arreglo_v2='{"version":2,"texto":"","acordes":[]}'`,
      "delete from public.escalas where contexto->>'instrumento'='saxoTenorBb'",
      `select public.ydale_actualizar_pizarra('${pizarra}',3,'{"version":2,"elementos":[]}')`,
    ]) await assert.rejects(db.exec(sql), { code: '40001' })
    await cliente(3)
    assert.equal((await consulta("select contexto from public.escalas where contexto->>'instrumento'='saxoTenorBb'")).length, 1)
    await sesion(invitado)
    assert.deepEqual(await consulta('select * from public.digitaciones_bajo4'), [])
    assert.deepEqual(await consulta('select * from public.temas'), [])
    await sesion(propietario)
    await db.exec("select set_config('request.headers','{}',false)")
    await assert.rejects(db.exec("update public.temas set notas='v1'"), { code: '40001' })
    await assert.rejects(db.exec(`select public.ydale_actualizar_pizarra('${pizarra}',3,'${contenido}')`), { code: '40001' })
    assert.deepEqual(await consulta('select contexto from public.escalas'), [{ contexto: null }])
    assert.deepEqual(await consulta('select * from public.pizarras'), [])
    assert.equal((await consulta('select notas from public.temas'))[0].notas, 'texto original')
  } finally { await db.close() }
})
