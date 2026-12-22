-- Manifiesto previo y posterior. Guardar la salida localmente y comparar por tabla e ID.
begin read only;
set local timezone = 'UTC';
with filas(tabla, id, datos) as (
  select 'temas', id::text, to_jsonb(t) - 'usuario_id' from public.temas t
  union all select 'escalas', id::text, to_jsonb(e) - 'usuario_id' from public.escalas e
  union all select 'imagenes_escala', id::text, to_jsonb(i) - 'usuario_id' from public.imagenes_escala i
  union all select 'pizarras', id::text, to_jsonb(p) - 'usuario_id' from public.pizarras p
  union all select 'setlists', id::text, to_jsonb(s) - 'usuario_id' from public.setlists s
  union all select 'setlist_songs', id::text, to_jsonb(ss) - 'usuario_id' from public.setlist_songs ss
  union all select 'digitaciones_arpegios', usuario_id::text || '/' || calidad || '/' || patron, to_jsonb(d)
    from public.digitaciones_arpegios d
)
select tabla, id, encode(sha256(convert_to(datos::text, 'UTF8')), 'hex') as sha256
from filas order by tabla, id;

select bucket_id, name, metadata->>'size' as bytes, metadata->>'mimetype' as tipo
from storage.objects where bucket_id = 'escalas' order by name;
commit;
