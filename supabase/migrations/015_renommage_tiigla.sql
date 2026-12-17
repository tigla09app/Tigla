-- =====================================================================
-- Tiigla · Migration 015 · Renommage de la plateforme (TIGLA devient Tiigla)
-- À exécuter après la migration 014. Réexécutable sans danger.
-- Met à jour les deux textes enregistrés en base qui contenaient l'ancien nom.
-- =====================================================================
update public.parametres_plateforme set valeur = 'Service client Tiigla' where cle = 'contact_nom' and valeur = 'Service client TIGLA';

create or replace function public.admin_equipe_ajouter(p_email text, p_role text default 'support')
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  perform public.admin_garde(true);
  if p_role not in ('administrateur', 'support') then raise exception 'Rôle invalide.'; end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then raise exception 'Aucun compte avec cet email : la personne doit d''abord s''inscrire sur Tiigla.'; end if;
  insert into public.admins_plateforme (user_id, role, cree_par) values (v_user, p_role, auth.uid())
  on conflict (user_id) do update set role = excluded.role;
  perform public.journaliser_admin('admin_ajoute', 'admin', v_user, jsonb_build_object('email', p_email, 'role', p_role));
end $$;
revoke all on function public.admin_equipe_ajouter(text, text) from public, anon;
grant execute on function public.admin_equipe_ajouter(text, text) to authenticated;
