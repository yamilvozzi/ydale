begin;

-- Las seis filas se guardan en Do, ordenadas de la sexta a la primera cuerda.
create function public.ydale_digitacion_arpegio_valida(calidad text, digitacion jsonb)
returns boolean language plpgsql immutable strict set search_path = ''
as $$
declare
  abiertas integer[] := array[40, 45, 50, 55, 59, 64];
  intervalos integer[] := case calidad
    when '' then array[0, 4, 7] when 'm' then array[0, 3, 7]
    when 'dim' then array[0, 3, 6] when 'aug' then array[0, 4, 8]
    when '7' then array[0, 4, 7, 10] when 'maj7' then array[0, 4, 7, 11]
    when 'm7' then array[0, 3, 7, 10] when 'm7b5' then array[0, 3, 6, 10]
    when 'dim7' then array[0, 3, 6, 9] end;
  alturas integer[] := '{}';
  fila jsonb;
  valor jsonb;
  anterior integer;
  traste integer;
  altura integer;
begin
  if intervalos is null or jsonb_typeof(digitacion) <> 'array' then return false; end if;
  if jsonb_array_length(digitacion) <> 6 then return false; end if;
  for cuerda in 1..6 loop
    fila := digitacion->(cuerda - 1);
    if jsonb_typeof(fila) <> 'array' then return false; end if;
    if jsonb_array_length(fila) > 10 then return false; end if;
    anterior := null;
    for valor in select * from jsonb_array_elements(fila) loop
      if jsonb_typeof(valor) <> 'number' or valor::text !~ '^-?[0-9]{1,2}$' then return false; end if;
      traste := valor::text::integer;
      altura := abiertas[cuerda] + traste;
      if (anterior is not null and traste <= anterior)
        or altura not between 39 and 76
        or not (altura % 12 = any(intervalos))
        or altura = any(alturas) then return false; end if;
      alturas := array_append(alturas, altura);
      anterior := traste;
    end loop;
  end loop;
  return cardinality(alturas) between 7 and 10 and
    (select array_agg(distinct h % 12 order by h % 12) from unnest(alturas) h) = intervalos;
end;
$$;

create table public.digitaciones_arpegios (
  usuario_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  calidad text not null check (calidad in ('', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'm7b5', 'dim7')),
  patron smallint not null check (patron between 1 and 5),
  digitacion jsonb not null check (public.ydale_digitacion_arpegio_valida(calidad, digitacion) is true),
  revision uuid not null default gen_random_uuid(),
  primary key (usuario_id, calidad, patron)
);

revoke all on table public.digitaciones_arpegios from public, anon, authenticated;
grant select, insert, delete on table public.digitaciones_arpegios to authenticated;
grant update (digitacion, revision) on table public.digitaciones_arpegios to authenticated;
revoke all on function public.ydale_digitacion_arpegio_valida(text, jsonb) from public, anon;
grant execute on function public.ydale_digitacion_arpegio_valida(text, jsonb) to authenticated;

alter table public.digitaciones_arpegios enable row level security;
create policy digitaciones_propias_leer on public.digitaciones_arpegios
  for select to authenticated using ((select auth.uid()) = usuario_id);
create policy digitaciones_propias_crear on public.digitaciones_arpegios
  for insert to authenticated with check ((select auth.uid()) = usuario_id);
create policy digitaciones_propias_modificar on public.digitaciones_arpegios
  for update to authenticated using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);
create policy digitaciones_propias_eliminar on public.digitaciones_arpegios
  for delete to authenticated using ((select auth.uid()) = usuario_id);

commit;
