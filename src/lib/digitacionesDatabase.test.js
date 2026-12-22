import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { digitacionOriginal } from './cagedArpegios.js'
import { preferenciasValidas } from './preferenciasDigitacion.js'

const migracion = await readFile(new URL('../../supabase/migrations/202612220001_digitaciones_arpegios.sql', import.meta.url), 'utf8')
const ana = '00000000-0000-4000-8000-000000000001'
const leo = '00000000-0000-4000-8000-000000000002'
const version = '00000000-0000-4000-8000-000000000003'
const personalizada = [[12], [10, 13], [10], [9, 12], [11, 13], [12]]
const originales = (calidad, patron) => JSON.stringify(digitacionOriginal(calidad, patron))

test('la lectura descarta filas ajenas, corruptas o con una octava cambiada', () => {
  const fila = { usuario_id: ana, calidad: '7', patron: 5, digitacion: personalizada, revision: version }
  const incorrecta = personalizada.map((trastes, fila) => fila === 3 ? [12, 21] : trastes)
  const filas = preferenciasValidas([
    fila,
    { ...fila, usuario_id: leo, patron: 3 },
    { ...fila, patron: 1, digitacion: incorrecta },
    { ...fila, calidad: 'constructor' },
    { ...fila, patron: 4, revision: null },
  ], ana)
  assert.deepEqual(filas, new Map([['7:5', fila]]))
})

test('PostgreSQL aplica RLS por cuenta, identidad por patrón y validación de coordenadas', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      grant usage on schema auth to anon, authenticated;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable
      as 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
      insert into auth.users values ('${ana}'), ('${leo}');
    `)
    await db.exec(migracion)
    const consultar = (sql, params) => db.query(sql, params).then(r => r.rows)
    const autenticar = id => consultar("select set_config('request.jwt.claim.sub', $1, false)", [id])
    const tabla = 'public.digitaciones_arpegios'

    await db.exec('set role anon')
    await assert.rejects(db.query(`select * from ${tabla}`), { code: '42501' })
    await assert.rejects(db.query(`insert into ${tabla} (calidad, patron, digitacion) values ('7', 5, $1)`,
      [JSON.stringify(personalizada)]), { code: '42501' })

    await db.exec('set role authenticated')
    await autenticar(ana)
    for (const calidad of ['', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5', 'dim7']) for (let patron = 1; patron <= 5; patron++) {
      const [fila] = await consultar('select public.ydale_digitacion_arpegio_valida($1, $2::jsonb) as valida',
        [calidad, originales(calidad, patron)])
      assert.equal(fila.valida, true, `${calidad} · ${patron}`)
    }
    const agregar = digitacion => consultar(`insert into ${tabla} (calidad, patron, digitacion) values ('7', 5, $1) returning *`, [JSON.stringify(digitacion)])
    const [deAna] = await agregar(personalizada)
    assert.equal(deAna.usuario_id, ana)
    assert.deepEqual(deAna.digitacion, personalizada)
    await assert.rejects(agregar(personalizada), { code: '23505' })
    await assert.rejects(db.query(`insert into ${tabla} (usuario_id, calidad, patron, digitacion) values ($1,'7', 5, $2)`,
      [leo, originales('7', 5)]), { code: '42501' })
    await assert.rejects(db.query(`update ${tabla} set digitacion = $1 where usuario_id = $2`,
      [JSON.stringify([[12], [10, 13], [10, 10], [9, 12], [11, 13], [12]]), ana]), { code: '23514' })
    await assert.rejects(db.query(`update ${tabla} set usuario_id = $1 where usuario_id = $2`, [leo, ana]), { code: '42501' })
    assert.deepEqual(await consultar(`update ${tabla} set revision = $1 where revision = $1 returning revision`, [version]), [])
    assert.deepEqual(await consultar(`update ${tabla} set revision = $1 where revision = $2 returning revision`, [version, deAna.revision]), [{ revision: version }])

    await autenticar(leo)
    assert.deepEqual(await consultar(`select * from ${tabla}`), [])
    assert.deepEqual(await consultar(`update ${tabla} set revision = $1 where usuario_id = $2 returning revision`, [version, ana]), [])
    assert.deepEqual(await consultar(`delete from ${tabla} where usuario_id = $1 returning revision`, [ana]), [])
    await agregar(digitacionOriginal('7', 5))
    assert.equal((await consultar(`select * from ${tabla}`))[0].usuario_id, leo)
    await autenticar(ana)
    assert.deepEqual(await consultar(`delete from ${tabla} where usuario_id = $1 and revision = $2 returning revision`, [ana, version]), [{ revision: version }])
    assert.deepEqual(await consultar(`select * from ${tabla}`), [])
    await autenticar(leo)
    assert.equal((await consultar(`select * from ${tabla}`)).length, 1)
  } finally {
    await db.close()
  }
})
