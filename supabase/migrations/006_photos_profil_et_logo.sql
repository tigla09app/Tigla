-- =====================================================================
-- TIGLA · Migration 006 · Photo de profil et logo d'atelier (V4)
-- À exécuter APRÈS la migration 005. Réexécutable sans danger.
-- Stockage de test : Supabase Storage (le passage à Cloudflare R2 se fera en fin de projet).
-- =====================================================================

alter table public.profils  add column if not exists photo_path text;
alter table public.ateliers add column if not exists logo_path  text;

-- Bucket des photos de profil et logos (lecture publique par lien, écriture contrôlée)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- Qui peut écrire où ?
--   profils/<id_utilisateur>/...  : uniquement l'utilisateur concerné
--   ateliers/<id_atelier>/...     : uniquement le responsable ou un gestionnaire de l'atelier
create or replace function public.peut_gerer_chemin_avatar(p_name text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_parts text[] := string_to_array(p_name, '/');
begin
  if v_parts[1] = 'profils' then
    return v_parts[2] = auth.uid()::text;
  elsif v_parts[1] = 'ateliers' then
    return public.est_gestionnaire(v_parts[2]::uuid);
  end if;
  return false;
exception when others then
  return false;
end $$;
grant execute on function public.peut_gerer_chemin_avatar(text) to authenticated;

drop policy if exists avatars_insertion on storage.objects;
create policy avatars_insertion on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and public.peut_gerer_chemin_avatar(name));

drop policy if exists avatars_modification on storage.objects;
create policy avatars_modification on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and public.peut_gerer_chemin_avatar(name))
  with check (bucket_id = 'avatars' and public.peut_gerer_chemin_avatar(name));

drop policy if exists avatars_suppression on storage.objects;
create policy avatars_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.peut_gerer_chemin_avatar(name));
