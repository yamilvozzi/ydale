-- Cancela la ventana sólo si la migración multiusuario no se confirmó.
begin;
set local lock_timeout = '10s';

lock table public.temas, public.escalas, public.imagenes_escala, public.pizarras,
  public.setlists, public.setlist_songs, public.digitaciones_arpegios in access exclusive mode;

do $$
declare nombre text;
begin
  if to_regnamespace('ydale_privado') is not null then
    raise exception 'El esquema multiusuario está activo. No reabrir el acceso anterior.';
  end if;
  if not exists (
    select from pg_policies where schemaname = 'public' and tablename = 'temas'
      and policyname = 'ydale_ventana_migracion'
  ) then
    raise exception 'No hay una ventana del esquema anterior que deshacer.';
  end if;
  foreach nombre in array array['temas', 'escalas', 'imagenes_escala', 'pizarras',
    'setlists', 'setlist_songs', 'digitaciones_arpegios'] loop
    execute format('drop policy if exists ydale_ventana_migracion on public.%I', nombre);
  end loop;
end;
$$;

grant execute on function public.ydale_crear_pizarra(uuid, text, date, jsonb),
  public.ydale_actualizar_pizarra(uuid, integer, jsonb, text, date),
  public.ydale_eliminar_pizarra(uuid, integer),
  public.ydale_save_setlist(uuid, integer, text, date, text, jsonb),
  public.ydale_delete_setlist(uuid, integer) to anon, authenticated;
drop policy if exists ydale_ventana_migracion on storage.objects;
commit;
