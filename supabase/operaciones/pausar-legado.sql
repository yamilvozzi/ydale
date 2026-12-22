-- Ventana de mantenimiento del esquema anterior. Ejecutar antes del respaldo final.
begin;
set local lock_timeout = '10s';

lock table public.temas, public.escalas, public.imagenes_escala, public.pizarras,
  public.setlists, public.setlist_songs, public.digitaciones_arpegios in access exclusive mode;

do $$
declare nombre text;
begin
  if to_regnamespace('ydale_privado') is not null then
    raise exception 'La migración multiusuario ya está aplicada.';
  end if;
  foreach nombre in array array['temas', 'escalas', 'imagenes_escala', 'pizarras',
    'setlists', 'setlist_songs', 'digitaciones_arpegios'] loop
    execute format('drop policy if exists ydale_ventana_migracion on public.%I', nombre);
    execute format('create policy ydale_ventana_migracion on public.%I as restrictive
      for all to anon, authenticated using (false) with check (false)', nombre);
  end loop;
end;
$$;

-- Las escrituras del cliente anterior mediante SECURITY DEFINER eluden RLS.
revoke execute on function public.ydale_crear_pizarra(uuid, text, date, jsonb),
  public.ydale_actualizar_pizarra(uuid, integer, jsonb, text, date),
  public.ydale_eliminar_pizarra(uuid, integer),
  public.ydale_save_setlist(uuid, integer, text, date, text, jsonb),
  public.ydale_delete_setlist(uuid, integer) from public, anon, authenticated;

drop policy if exists ydale_ventana_migracion on storage.objects;
create policy ydale_ventana_migracion on storage.objects as restrictive
  for all to anon, authenticated using (bucket_id <> 'escalas') with check (bucket_id <> 'escalas');
commit;
