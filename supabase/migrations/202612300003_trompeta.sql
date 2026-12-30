-- Etapa 5. Ampliar la lista de contextos permitidos sin tocar las filas ni las políticas.
begin;
alter table public.escalas drop constraint escalas_contexto_check,
  add constraint escalas_contexto_check check (contexto is null or contexto in (
    '{"instrumento":"guitarra","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo4","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"bajo5","afinacion":"estandar"}'::jsonb,
    '{"instrumento":"trompetaBb","afinacion":"Bb"}'::jsonb));

-- Conservar Si♭ de concierto como tal para obtener Do escrito en vez de Si♯.
alter table public.escalas drop constraint escalas_tonica_check,
  add constraint escalas_tonica_check check (
    tonica in ('C','C#','D','D#','E','F','F#','G','G#','A','A#','B')
    or (contexto is not null and contexto->>'instrumento' = 'trompetaBb'
      and tonica in ('Db','Eb','Gb','Ab','Bb'))
  );
commit;
