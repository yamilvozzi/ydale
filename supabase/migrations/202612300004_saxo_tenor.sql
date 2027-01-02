-- Etapa 5B. Ampliar la lista de contextos permitidos sin tocar las filas ni las políticas.
begin;
alter table public.escalas drop constraint escalas_contexto_check,
  add constraint escalas_contexto_check check (contexto is null or contexto in (
    '{"instrumento":"guitarra","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo4","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo5","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"trompetaBb","afinacion":"Bb"}'::jsonb,
    '{"instrumento":"saxoTenorBb","afinacion":"Bb"}'::jsonb));

-- Conservar Si♭ de concierto como tal para obtener Do escrito en vez de Si♯.
alter table public.escalas drop constraint escalas_tonica_check,
  add constraint escalas_tonica_check check (
    tonica in ('C','C#','D','D#','E','F','F#','G','G#','A','A#','B')
    or (contexto is not null and contexto->>'instrumento' in ('trompetaBb','saxoTenorBb')
      and tonica in ('Db','Eb','Gb','Ab','Bb'))
  );

-- Compatibilidad del protocolo, independiente de la autorización por cuenta.
create or replace function public.ydale_cliente_v2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-client-info'
    in ('ydale-v2', 'ydale-v3'), false)
$$;

-- También se ejecuta al borrar en cascada o modificar por RPC.
create function public.ydale_proteger_saxo() returns trigger
language plpgsql set search_path = '' as $$
declare
  documento jsonb;
begin
  if (nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-client-info')
      is distinct from 'ydale-v3' then
    if tg_table_name = 'temas' then
      documento := old.arreglo_v2::jsonb;
    elsif tg_table_name = 'escalas' then
      documento := old.contexto;
    else
      documento := old.contenido;
    end if;
    if jsonb_path_exists(documento, '$.**.instrumento ? (@ == "saxoTenorBb")') then
      raise exception 'Actualizá el cliente para editar datos de saxo tenor' using errcode = '40001';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger proteger_saxo before update or delete on public.temas
  for each row execute function public.ydale_proteger_saxo();
create trigger proteger_saxo before update or delete on public.pizarras
  for each row execute function public.ydale_proteger_saxo();
create trigger proteger_saxo before update or delete on public.escalas
  for each row execute function public.ydale_proteger_saxo();
commit;
