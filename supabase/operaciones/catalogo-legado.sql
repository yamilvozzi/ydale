-- Comparar con las migraciones locales antes de registrar versiones históricas.
begin read only;

select version, name, cardinality(statements) as sentencias
from supabase_migrations.schema_migrations order by version;

select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

select t.relname as tabla, c.conname, pg_get_constraintdef(c.oid) as definicion
from pg_constraint c join pg_class t on t.oid = c.conrelid
where t.relnamespace = 'public'::regnamespace
order by t.relname, c.conname;

select tablename, indexdef from pg_indexes
where schemaname = 'public' order by tablename, indexname;

select t.relname as tabla, pg_get_triggerdef(tr.oid) as definicion
from pg_trigger tr join pg_class t on t.oid = tr.tgrelid
where t.relnamespace = 'public'::regnamespace and not tr.tgisinternal
order by t.relname, tr.tgname;

select n.nspname as esquema, t.relname as objeto, t.relrowsecurity as rls,
       has_table_privilege('anon', t.oid, 'select') as anon_lee,
       has_table_privilege('anon', t.oid, 'insert,update,delete') as anon_escribe,
       has_table_privilege('authenticated', t.oid, 'select') as autenticado_lee,
       has_any_column_privilege('authenticated', t.oid, 'update') as autenticado_actualiza
from pg_class t join pg_namespace n on n.oid = t.relnamespace
where t.relkind in ('r', 'p', 'v', 'm') and
  (n.nspname = 'public' or (n.nspname = 'storage' and t.relname in ('buckets', 'objects')))
order by n.nspname, t.relname;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies where schemaname = 'public'
  or (schemaname = 'storage' and tablename in ('buckets', 'objects'))
order by schemaname, tablename, policyname;

select p.oid::regprocedure as funcion, pg_get_functiondef(p.oid) as definicion,
       has_function_privilege('anon', p.oid, 'execute') as anon_ejecuta,
       has_function_privilege('authenticated', p.oid, 'execute') as autenticado_ejecuta
from pg_proc p where pronamespace = 'public'::regnamespace and p.prokind = 'f'
order by p.proname, p.oid;

commit;
