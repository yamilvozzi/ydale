begin;
set local lock_timeout = '10s';

-- Los bloqueos mantienen la asignación y las verificaciones en una sola instantánea.
lock table public.temas, public.escalas, public.imagenes_escala, public.pizarras,
  public.setlists, public.setlist_songs, public.digitaciones_arpegios in access exclusive mode;

create schema ydale_privado;
revoke all on schema ydale_privado from public, anon, authenticated;

create table ydale_privado.propietario_legado (
  unico boolean primary key default true check (unico),
  usuario_id uuid not null references auth.users(id) on delete restrict
);
revoke all on ydale_privado.propietario_legado from public, anon, authenticated;

do $verificar$
declare
  usuario uuid := nullif(current_setting('ydale.propietario_uuid', true), '')::uuid;
  google_sub text := nullif(current_setting('ydale.google_sub', true), '');
  correo text := nullif(current_setting('ydale.google_correo', true), '');
  hay_datos boolean;
begin
  select exists (
    select 1 from public.temas union all
    select 1 from public.escalas union all
    select 1 from public.imagenes_escala union all
    select 1 from public.setlists union all
    select 1 from public.setlist_songs union all
    select 1 from public.pizarras union all
    select 1 from public.digitaciones_arpegios union all
    select 1 from storage.objects where bucket_id = 'escalas'
  ) into hay_datos;

  if usuario is not null or google_sub is not null or correo is not null or hay_datos then
    if usuario is null or google_sub is null or correo is null or not exists (
      select 1 from auth.users u join auth.identities i on i.user_id = u.id
      where u.id = usuario and not u.is_anonymous and u.deleted_at is null and u.email_confirmed_at is not null
        and i.provider = 'google' and i.provider_id = google_sub
        and lower(i.identity_data->>'email') = lower(correo)
        and i.identity_data->>'email_verified' = 'true'
    ) then
      raise exception 'Falta verificar el UUID, la identidad de Google y su correo para asignar el legado.';
    end if;
    if exists (select 1 from public.digitaciones_arpegios where usuario_id <> usuario) then
      raise exception 'Las digitaciones existentes pertenecen a otro UUID. Verificá la vinculación antes de continuar.';
    end if;
    insert into ydale_privado.propietario_legado (usuario_id) values (usuario);
  end if;

  if exists (select 1 from storage.buckets where id = 'escalas' and public is distinct from false) then
    raise exception 'Configurá primero el bucket escalas como privado desde Storage.';
  end if;
  if exists (
    select 1 from public.imagenes_escala i where not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'escalas' and i.storage_path = o.name
    )
  ) or exists (
    select 1 from storage.objects o where o.bucket_id = 'escalas' and not exists (
      select 1 from public.imagenes_escala i where i.storage_path = o.name
    )
  ) then
    raise exception 'El inventario de imágenes y objetos no coincide. Revisá el respaldo antes de continuar.';
  end if;
end;
$verificar$;

alter table public.temas add column usuario_id uuid references auth.users(id) on delete restrict;
alter table public.pizarras add column usuario_id uuid references auth.users(id) on delete restrict;
alter table public.setlists add column usuario_id uuid references auth.users(id) on delete restrict;
alter table public.escalas add column usuario_id uuid;
alter table public.imagenes_escala add column usuario_id uuid;
alter table public.setlist_songs add column usuario_id uuid;

-- La fecha de modificación original forma parte del respaldo que se conserva.
alter table public.temas disable trigger trigger_actualizar_updated_at;
update public.temas set usuario_id = (select usuario_id from ydale_privado.propietario_legado);
alter table public.temas enable trigger trigger_actualizar_updated_at;
alter function public.actualizar_updated_at() set search_path = '';
update public.pizarras set usuario_id = (select usuario_id from ydale_privado.propietario_legado);
update public.setlists set usuario_id = (select usuario_id from ydale_privado.propietario_legado);
update public.escalas e set usuario_id = t.usuario_id from public.temas t where t.id = e.tema_id;
update public.imagenes_escala i set usuario_id = t.usuario_id from public.temas t where t.id = i.tema_id;
update public.setlist_songs ss set usuario_id = s.usuario_id from public.setlists s where s.id = ss.setlist_id;

alter table public.temas alter column usuario_id set not null, alter column usuario_id set default auth.uid(),
  add constraint temas_usuario_id_key unique (usuario_id, id);
alter table public.pizarras alter column usuario_id set not null, alter column usuario_id set default auth.uid();
alter table public.setlists alter column usuario_id set not null, alter column usuario_id set default auth.uid(),
  add constraint setlists_usuario_id_key unique (usuario_id, id);
alter table public.escalas alter column usuario_id set not null, alter column usuario_id set default auth.uid(),
  drop constraint escalas_tema_id_fkey,
  add constraint escalas_tema_id_fkey foreign key (usuario_id, tema_id) references public.temas(usuario_id, id) on delete cascade;
alter table public.imagenes_escala alter column usuario_id set not null, alter column usuario_id set default auth.uid(),
  drop constraint imagenes_escala_tema_id_fkey,
  add constraint imagenes_escala_tema_id_fkey foreign key (usuario_id, tema_id) references public.temas(usuario_id, id) on delete cascade;
alter table public.setlist_songs alter column usuario_id set not null, alter column usuario_id set default auth.uid(),
  drop constraint setlist_songs_setlist_id_fkey, drop constraint setlist_songs_song_id_fkey,
  add constraint setlist_songs_setlist_id_fkey foreign key (usuario_id, setlist_id) references public.setlists(usuario_id, id) on delete cascade,
  add constraint setlist_songs_song_id_fkey foreign key (usuario_id, song_id) references public.temas(usuario_id, id) on delete cascade;

create index temas_usuario_nombre_idx on public.temas (usuario_id, nombre);
create index pizarras_usuario_modificacion_idx on public.pizarras (usuario_id, updated_at desc, id);
create index setlists_usuario_fecha_idx on public.setlists (usuario_id, date desc, created_at desc, id);
create index escalas_usuario_tema_orden_idx on public.escalas (usuario_id, tema_id, orden, created_at);
create index imagenes_usuario_tema_idx on public.imagenes_escala (usuario_id, tema_id);
create index imagenes_usuario_ruta_idx on public.imagenes_escala (usuario_id, storage_path);
create index setlist_songs_usuario_setlist_idx on public.setlist_songs (usuario_id, setlist_id, position);
create index setlist_songs_usuario_song_idx on public.setlist_songs (usuario_id, song_id);

drop policy "acceso total temas" on public.temas;
drop policy escalas_select_publico on public.escalas;
drop policy escalas_insert_publico on public.escalas;
drop policy escalas_update_publico on public.escalas;
drop policy escalas_delete_publico on public.escalas;
drop policy "acceso total imagenes_escala" on public.imagenes_escala;
drop policy pizarras_lectura_compartida on public.pizarras;
drop policy setlists_read on public.setlists;
drop policy setlist_songs_read on public.setlist_songs;

revoke all on public.temas, public.escalas, public.imagenes_escala, public.pizarras,
  public.setlists, public.setlist_songs from public, anon, authenticated;
grant select on public.temas, public.escalas, public.imagenes_escala, public.pizarras,
  public.setlists, public.setlist_songs to authenticated;
grant insert, delete on public.temas, public.escalas to authenticated;
grant update (nombre, artista, letra, tonalidad, escala_nombre, estructura, percusion, notas) on public.temas to authenticated;
grant update (id, tema_id, tonica, tipo, orden) on public.escalas to authenticated;

create policy temas_propios on public.temas for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy escalas_propias on public.escalas for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy imagenes_propias on public.imagenes_escala for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy pizarras_propias on public.pizarras for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy setlists_propios on public.setlists for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy setlist_songs_propias on public.setlist_songs for select to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists "lectura publica escalas" on storage.objects;
drop policy if exists "subir a escalas" on storage.objects;
drop policy if exists "borrar de escalas" on storage.objects;
create policy ydale_imagenes_no_anonimas on storage.objects as restrictive for all to anon
  using (bucket_id <> 'escalas') with check (bucket_id <> 'escalas');
create policy ydale_imagenes_lectura_propia on storage.objects for select to authenticated
  using (bucket_id = 'escalas' and exists (
    select 1 from public.imagenes_escala i where i.usuario_id = (select auth.uid())
      and i.storage_path = objects.name
  ));
create policy ydale_imagenes_limitar_lectura on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'escalas' or exists (
    select 1 from public.imagenes_escala i where i.usuario_id = (select auth.uid())
      and i.storage_path = objects.name
  ));
create policy ydale_imagenes_sin_subida on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'escalas');
create policy ydale_imagenes_sin_edicion on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'escalas') with check (bucket_id <> 'escalas');
create policy ydale_imagenes_sin_borrado on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'escalas');

create or replace function public.ydale_crear_pizarra(p_id uuid, p_titulo text, p_fecha date, p_contenido jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare fila public.pizarras; usuario uuid := auth.uid();
begin
  if usuario is null then raise exception 'Sesión requerida' using errcode = '42501'; end if;
  insert into public.pizarras (id, titulo, fecha, contenido, usuario_id)
  values (p_id, btrim(p_titulo), p_fecha, p_contenido, usuario)
  on conflict (id) do nothing returning * into fila;
  if not found then
    select * into fila from public.pizarras where id = p_id and usuario_id = usuario;
    if not found or fila.revision <> 1 or fila.titulo is distinct from btrim(p_titulo)
      or fila.fecha is distinct from p_fecha or fila.contenido is distinct from p_contenido then
      raise exception 'La pizarra cambió' using errcode = '40001';
    end if;
  end if;
  return to_jsonb(fila) - 'contenido' - 'usuario_id';
end;
$$;

create or replace function public.ydale_actualizar_pizarra(
  p_id uuid, p_revision integer, p_contenido jsonb default null,
  p_titulo text default null, p_fecha date default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare fila public.pizarras; usuario uuid := auth.uid();
begin
  if usuario is null then raise exception 'Sesión requerida' using errcode = '42501'; end if;
  if (p_contenido is null) = (p_titulo is null) or (p_titulo is null and p_fecha is not null) then
    raise exception 'Cambios de pizarra inválidos' using errcode = '22023';
  end if;
  update public.pizarras
  set contenido = coalesce(p_contenido, contenido), titulo = coalesce(btrim(p_titulo), titulo),
      fecha = case when p_titulo is null then fecha else p_fecha end,
      updated_at = clock_timestamp(), revision = revision + 1
  where id = p_id and usuario_id = usuario and revision = p_revision returning * into fila;
  if not found then raise exception 'La pizarra cambió o fue eliminada' using errcode = '40001'; end if;
  return to_jsonb(fila) - 'contenido' - 'usuario_id';
end;
$$;

create or replace function public.ydale_eliminar_pizarra(p_id uuid, p_revision integer)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare eliminado uuid; usuario uuid := auth.uid();
begin
  if usuario is null then raise exception 'Sesión requerida' using errcode = '42501'; end if;
  delete from public.pizarras where id = p_id and usuario_id = usuario and revision = p_revision returning id into eliminado;
  if not found then raise exception 'La pizarra cambió o fue eliminada' using errcode = '40001'; end if;
  return eliminado;
end;
$$;

create or replace function public.ydale_get_setlist(p_id uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select (to_jsonb(s) - 'usuario_id') || jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ss.id, 'song_id', ss.song_id, 'position', ss.position,
      'nombre', t.nombre, 'artista', t.artista
    ) order by ss.position)
    from public.setlist_songs ss join public.temas t on t.id = ss.song_id and t.usuario_id = ss.usuario_id
    where ss.setlist_id = s.id and ss.usuario_id = s.usuario_id
  ), '[]'::jsonb))
  from public.setlists s where s.id = p_id and s.usuario_id = (select auth.uid());
$$;

create or replace function public.ydale_save_setlist(
  p_id uuid, p_revision integer, p_title text, p_date date, p_place text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actual public.setlists;
  entrada public.setlist_songs;
  elemento jsonb;
  indice integer := 0;
  usuario uuid := auth.uid();
begin
  if usuario is null then raise exception 'Sesión requerida' using errcode = '42501'; end if;
  if p_id is null or p_title is null or length(btrim(p_title)) not between 1 and 200
    or p_date is null or length(p_place) > 300 or p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Datos de setlist inválidos' using errcode = '22023';
  end if;
  select * into actual from public.setlists where id = p_id and usuario_id = usuario for update;
  if found then
    if p_revision is null or actual.revision <> p_revision then
      raise exception 'El setlist cambió; recargar antes de guardar' using errcode = '40001';
    end if;
    update public.setlists set title = btrim(p_title), date = p_date,
      place = nullif(btrim(p_place), ''), updated_at = now(), revision = revision + 1
    where id = p_id and usuario_id = usuario returning * into actual;
  else
    if p_revision is not null then
      raise exception 'El setlist cambió o fue eliminado' using errcode = '40001';
    end if;
    insert into public.setlists (id, title, date, place, usuario_id)
    values (p_id, btrim(p_title), p_date, nullif(btrim(p_place), ''), usuario)
    on conflict (id) do nothing returning * into actual;
    if not found then raise exception 'El setlist cambió' using errcode = '40001'; end if;
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    join public.setlist_songs ss on ss.id = (e->>'id')::uuid and ss.usuario_id = usuario
    where ss.setlist_id <> p_id or to_jsonb(ss.song_id) is distinct from e->'song_id'
  ) or (select count(*) <> count(distinct e->>'id') from jsonb_array_elements(p_items) e) then
    raise exception 'Referencias de setlist inválidas' using errcode = '22023';
  end if;

  delete from public.setlist_songs ss where ss.setlist_id = p_id and ss.usuario_id = usuario
    and not exists (select 1 from jsonb_array_elements(p_items) e where (e->>'id')::uuid = ss.id);
  for elemento in select value from jsonb_array_elements(p_items) loop
    entrada := jsonb_populate_record(null::public.setlist_songs, elemento);
    if not exists (select 1 from public.temas where id = entrada.song_id and usuario_id = usuario) then
      raise exception 'Un tema ya no está en tu repertorio' using errcode = '23503';
    end if;
    insert into public.setlist_songs (id, setlist_id, song_id, position, usuario_id)
    values (entrada.id, p_id, entrada.song_id, indice, usuario)
    on conflict (id) do update set position = excluded.position
    where public.setlist_songs.usuario_id = usuario and public.setlist_songs.setlist_id = p_id
      and public.setlist_songs.song_id = excluded.song_id;
    if not found then raise exception 'Referencia modificada por otra sesión' using errcode = '40001'; end if;
    indice := indice + 1;
  end loop;
  return to_jsonb(actual) - 'usuario_id';
end;
$$;

create or replace function public.ydale_delete_setlist(p_id uuid, p_revision integer) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare eliminado uuid; usuario uuid := auth.uid();
begin
  if usuario is null then raise exception 'Sesión requerida' using errcode = '42501'; end if;
  delete from public.setlists where id = p_id and usuario_id = usuario and revision = p_revision returning id into eliminado;
  if not found then raise exception 'El setlist cambió o fue eliminado' using errcode = '40001'; end if;
  return eliminado;
end;
$$;

create function public.ydale_es_propietario_legado() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from ydale_privado.propietario_legado where usuario_id = (select auth.uid()));
$$;

-- Conserva el texto exacto, incluso si se desconoce el formato o excede el límite de una pizarra.
create table public.pizarras_recuperadas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete restrict,
  pizarra_id uuid references public.pizarras(id) on delete set null,
  original text not null,
  created_at timestamptz not null default now()
);
create index pizarras_recuperadas_usuario_idx on public.pizarras_recuperadas (usuario_id);
alter table public.pizarras_recuperadas enable row level security;
revoke all on public.pizarras_recuperadas from public, anon, authenticated;
grant select on public.pizarras_recuperadas to authenticated;
create policy pizarras_recuperadas_propias on public.pizarras_recuperadas for select to authenticated
  using (usuario_id = (select auth.uid()));

create function public.ydale_recuperar_borrador(p_original text, p_contenido jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare archivo public.pizarras_recuperadas; proyecto uuid; usuario uuid := auth.uid();
begin
  -- Serializa reintentos y aperturas simultáneas del mismo borrador en esta cuenta.
  perform 1 from ydale_privado.propietario_legado where usuario_id = usuario for update;
  if not found then raise exception 'Cuenta sin acceso al legado' using errcode = '42501'; end if;
  select * into archivo from public.pizarras_recuperadas where usuario_id = usuario and original = p_original;
  if not found then
    if p_contenido is not null and octet_length(p_contenido::text) <= 1048576 then
      insert into public.pizarras (id, titulo, contenido, usuario_id)
      values (gen_random_uuid(), 'Pizarra recuperada', p_contenido, usuario) returning id into proyecto;
    end if;
    insert into public.pizarras_recuperadas (usuario_id, pizarra_id, original)
    values (usuario, proyecto, p_original) returning * into archivo;
  end if;
  return jsonb_build_object('id', archivo.id, 'pizarra_id', archivo.pizarra_id);
end;
$$;

revoke all on function public.ydale_crear_pizarra(uuid, text, date, jsonb),
  public.ydale_actualizar_pizarra(uuid, integer, jsonb, text, date),
  public.ydale_eliminar_pizarra(uuid, integer), public.ydale_get_setlist(uuid),
  public.ydale_save_setlist(uuid, integer, text, date, text, jsonb),
  public.ydale_delete_setlist(uuid, integer), public.ydale_es_propietario_legado(),
  public.ydale_recuperar_borrador(text, jsonb) from public, anon, authenticated;
grant execute on function public.ydale_crear_pizarra(uuid, text, date, jsonb),
  public.ydale_actualizar_pizarra(uuid, integer, jsonb, text, date),
  public.ydale_eliminar_pizarra(uuid, integer), public.ydale_get_setlist(uuid),
  public.ydale_save_setlist(uuid, integer, text, date, text, jsonb),
  public.ydale_delete_setlist(uuid, integer), public.ydale_es_propietario_legado(),
  public.ydale_recuperar_borrador(text, jsonb) to authenticated;

-- La protección de la ventana se retira sólo al quedar activadas las reglas privadas.
drop policy if exists ydale_ventana_migracion on public.temas;
drop policy if exists ydale_ventana_migracion on public.escalas;
drop policy if exists ydale_ventana_migracion on public.imagenes_escala;
drop policy if exists ydale_ventana_migracion on public.pizarras;
drop policy if exists ydale_ventana_migracion on public.setlists;
drop policy if exists ydale_ventana_migracion on public.setlist_songs;
drop policy if exists ydale_ventana_migracion on public.digitaciones_arpegios;
drop policy if exists ydale_ventana_migracion on storage.objects;

notify pgrst, 'reload schema';
commit;
