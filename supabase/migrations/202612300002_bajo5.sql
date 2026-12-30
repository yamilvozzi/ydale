-- Etapa 4B. Mantener la tabla, PK, permisos, revisiones y políticas de 4A.
begin;

alter table public.escalas drop constraint escalas_contexto_check,
  add constraint escalas_contexto_check check (contexto is null or contexto in (
    '{"instrumento":"guitarra","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo4","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo5","afinacion":"estandar"}'::jsonb));

-- Las plantillas de Do cubren trastes 0..12. De Si0 a Sol2 hay 20 semitonos.
create function public.ydale_filas_bajo(d jsonb, instrumento text) returns boolean
language plpgsql immutable strict set search_path = '' as $$
declare fila jsonb; t jsonb; anterior int;
begin
  if jsonb_typeof(d) <> 'array' then return false; end if;
  if instrumento = 'bajo4' then return public.ydale_filas_bajo4(d); end if;
  if instrumento <> 'bajo5' or jsonb_array_length(d) <> 5 then return false; end if;
  for fila in select jsonb_array_elements(d) loop
    if jsonb_typeof(fila) <> 'array' then return false; end if;
    anterior := -21;
    for t in select jsonb_array_elements(fila) loop
      if jsonb_typeof(t) <> 'number' or t::text !~ '^-?[0-9]{1,2}$' then return false; end if;
      if t::int <= anterior or t::int > 32 then return false; end if;
      anterior := t::int;
    end loop;
  end loop;
  return d <> '[[],[],[],[],[]]'::jsonb;
end;
$$;
alter table public.digitaciones_bajo4
  drop constraint digitaciones_bajo4_instrumento_check,
  drop constraint digitaciones_bajo4_digitacion_check,
  add constraint digitaciones_bajo4_instrumento_check check (instrumento in ('bajo4', 'bajo5')),
  add constraint digitaciones_bajo4_digitacion_check check (public.ydale_filas_bajo(digitacion, instrumento));

commit;
