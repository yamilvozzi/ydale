-- Esquema anterior a las migraciones versionadas, reconstruido del catálogo.
begin;

create table public.temas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  artista text,
  letra text,
  tonalidad text,
  escala_nombre text,
  estructura text,
  percusion text,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.actualizar_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trigger_actualizar_updated_at before update on public.temas
  for each row execute function public.actualizar_updated_at();

create table public.escalas (
  id uuid primary key default gen_random_uuid(),
  tema_id uuid not null references public.temas(id) on delete cascade,
  tonica text not null check (tonica in ('C','C#','D','D#','E','F','F#','G','G#','A','A#','B')),
  tipo text not null check (tipo in ('mayor','menor','pentatonica_mayor','pentatonica_menor','blues',
    'dorico','frigio','lidio','mixolidio','locrio')),
  orden integer not null default 0 check (orden >= 0),
  created_at timestamptz not null default now()
);
create index escalas_tema_id_orden_idx on public.escalas (tema_id, orden, created_at);

create table public.imagenes_escala (
  id uuid primary key default gen_random_uuid(),
  tema_id uuid not null references public.temas(id) on delete cascade,
  storage_path text not null,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.temas enable row level security;
alter table public.escalas enable row level security;
alter table public.imagenes_escala enable row level security;
grant select, insert, update, delete on public.temas, public.escalas, public.imagenes_escala to anon, authenticated;
create policy "acceso total temas" on public.temas for all using (true) with check (true);
create policy escalas_select_publico on public.escalas for select to anon, authenticated using (true);
create policy escalas_insert_publico on public.escalas for insert to anon, authenticated with check (true);
create policy escalas_update_publico on public.escalas for update to anon, authenticated using (true) with check (true);
create policy escalas_delete_publico on public.escalas for delete to anon, authenticated using (true);
create policy "acceso total imagenes_escala" on public.imagenes_escala for all using (true) with check (true);

-- La existencia del bucket y sus binarios se gestionan con Storage.
create policy "lectura publica escalas" on storage.objects for select using (bucket_id = 'escalas');
create policy "subir a escalas" on storage.objects for insert with check (bucket_id = 'escalas');
create policy "borrar de escalas" on storage.objects for delete using (bucket_id = 'escalas');
commit;
