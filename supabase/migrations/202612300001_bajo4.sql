-- Etapa 4A. Ejecutar sólo tras verificar la copia de seguridad y antes del nuevo cliente.
begin;

-- La cabecera discrimina versiones, nunca autoriza usuarios. Se mantienen las políticas por UUID.
create function public.ydale_cliente_v2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-client-info' = 'ydale-v2', false)
$$;

alter table public.temas add column arreglo_v2 text
  check (arreglo_v2 is null or (
    arreglo_v2::jsonb -> 'version' = '2'::jsonb
    and jsonb_typeof(arreglo_v2::jsonb -> 'texto') = 'string'
    and jsonb_typeof(arreglo_v2::jsonb -> 'acordes') = 'array'
  ) is true);
grant update (arreglo_v2) on public.temas to authenticated;

-- Las filas anteriores mantienen contexto NULL (guitarra estándar).
alter table public.escalas add column contexto jsonb
  check (contexto is null or contexto in (
    '{"instrumento":"guitarra","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo4","afinacion":"estandar"}'::jsonb));
grant update (contexto) on public.escalas to authenticated;
create policy escalas_compatibles on public.escalas as restrictive for all to authenticated
  using (contexto is null or public.ydale_cliente_v2())
  with check (contexto is null or public.ydale_cliente_v2());

alter table public.pizarras drop constraint pizarras_contenido_check,
  add constraint pizarras_contenido_check check ((
    jsonb_typeof(contenido) = 'object'
    and contenido->'version' in ('1'::jsonb, '2'::jsonb)
    and jsonb_typeof(contenido->'elementos') = 'array'
    and octet_length(contenido::text) <= 1048576
  ) is true);
create policy pizarras_compatibles on public.pizarras as restrictive for select to authenticated
  using (contenido->'version' = '1'::jsonb or public.ydale_cliente_v2());

-- Protege también las RPC de pizarra con privilegios del propietario.
create function public.ydale_proteger_v2() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'temas' then
    if old.arreglo_v2 is not null then
      if not public.ydale_cliente_v2() or (tg_op = 'UPDATE' and
          (new.notas is distinct from old.notas or new.arreglo_v2 is null)) then
        raise exception 'Arreglo v2 protegido' using errcode = '40001';
      end if;
    end if;
  elsif tg_table_name = 'escalas' then
    if tg_op = 'UPDATE' and old.contexto is distinct from new.contexto then
      raise exception 'Contexto inmutable' using errcode = '23514';
    end if;
    if old.contexto is not null and not public.ydale_cliente_v2() then
      raise exception 'Escala v2 protegida' using errcode = '40001';
    end if;
  elsif old.contenido->'version' = '2'::jsonb and
    (not public.ydale_cliente_v2() or (tg_op = 'UPDATE' and new.contenido->'version' <> '2'::jsonb)) then
      raise exception 'Pizarra v2 protegida' using errcode = '40001';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger proteger_arreglo before update or delete on public.temas
  for each row execute function public.ydale_proteger_v2();
create trigger proteger_contexto before update or delete on public.escalas
  for each row execute function public.ydale_proteger_v2();
create trigger proteger_pizarra before update or delete on public.pizarras
  for each row execute function public.ydale_proteger_v2();

-- Filas de grave a aguda. Las posiciones relativas a Do admiten valores negativos.
create function public.ydale_filas_bajo4(d jsonb) returns boolean
language plpgsql immutable strict set search_path = '' as $$
declare fila jsonb; t jsonb; anterior int;
begin
  if jsonb_typeof(d) <> 'array' or jsonb_array_length(d) <> 4 then return false; end if;
  for fila in select jsonb_array_elements(d) loop
    if jsonb_typeof(fila) <> 'array' then return false; end if;
    anterior := -16;
    for t in select jsonb_array_elements(fila) loop
      if jsonb_typeof(t) <> 'number' or t::text !~ '^-?[0-9]{1,2}$' then return false; end if;
      if t::int <= anterior or t::int > 27 then return false; end if;
      anterior := t::int;
    end loop;
  end loop;
  return d <> '[[],[],[],[]]'::jsonb;
end;
$$;
create table public.digitaciones_bajo4 (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  instrumento text not null default 'bajo4' check (instrumento = 'bajo4'),
  afinacion text not null default 'estandar' check (afinacion = 'estandar'),
  version_patron integer not null default 1 check (version_patron = 1),
  calidad text not null check (calidad in ('','m','dim','aug','7','maj7','m7','dim7','m7b5')),
  patron integer not null check (patron between 1 and 3),
  digitacion jsonb not null check (public.ydale_filas_bajo4(digitacion)),
  revision uuid not null default gen_random_uuid(),
  primary key (usuario_id, instrumento, afinacion, version_patron, calidad, patron)
);
alter table public.digitaciones_bajo4 enable row level security;
revoke all on public.digitaciones_bajo4 from public, anon, authenticated;
grant select, insert, delete, update(digitacion, revision) on public.digitaciones_bajo4 to authenticated;
create policy bajo4_propias on public.digitaciones_bajo4 for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
commit;
