-- =====================================================================
-- TIGLA · Migration 014 · Équipes d'atelier : invitations, rôles et permissions (V11)
-- À exécuter APRÈS la migration 013. Réexécutable sans danger.
-- Rôles : responsable (proprietaire) et gestionnaire = tous les droits de travail ;
--         collaborateur = droits choisis par le responsable (clients, commandes, avancement, paiements).
-- La lecture des dossiers reste ouverte à tous les membres ; ce sont les ÉCRITURES qui sont contrôlées.
-- =====================================================================

alter table public.membres_atelier add column if not exists permissions jsonb not null default '{}'::jsonb;

-- Les collaborateurs déjà existants gardent leurs droits de travail habituels (hors paiements)
update public.membres_atelier
set permissions = '{"clients_ecriture": true, "commandes_ecriture": true, "avancement": true, "paiements": false}'::jsonb
where role = 'collaborateur' and permissions = '{}'::jsonb;

-- Droit d'un membre : responsable et gestionnaire = oui ; collaborateur = selon sa fiche
create or replace function public.a_permission(p_atelier uuid, p_permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when m.role in ('proprietaire', 'gestionnaire') then true
                else coalesce((m.permissions ->> p_permission)::boolean, false) end
    from public.membres_atelier m
    where m.atelier_id = p_atelier and m.user_id = auth.uid() and m.actif
  ), false);
$$;
grant execute on function public.a_permission(uuid, text) to authenticated;

-- ---------- Invitations ----------
create table if not exists public.invitations (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  email        text not null,
  role         text not null check (role in ('gestionnaire', 'collaborateur')),
  permissions  jsonb not null default '{}'::jsonb,
  jeton        text not null unique,
  statut       text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'annulee')),
  invite_par   uuid references public.profils(id) on delete set null,
  cree_le      timestamptz not null default now(),
  expire_le    timestamptz not null default now() + interval '7 days',
  accepte_par  uuid references auth.users(id) on delete set null,
  accepte_le   timestamptz
);
create index if not exists idx_invitations_atelier on public.invitations(atelier_id, cree_le desc);

alter table public.invitations enable row level security;
drop policy if exists invitations_lecture on public.invitations;
create policy invitations_lecture on public.invitations for select to authenticated using (public.role_dans(atelier_id) = 'proprietaire');
grant select on public.invitations to authenticated;
grant all on public.invitations to service_role;
revoke all on public.invitations from anon;

create or replace function public.permissions_valides(p jsonb)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'clients_ecriture',   coalesce((p ->> 'clients_ecriture')::boolean, false),
    'commandes_ecriture', coalesce((p ->> 'commandes_ecriture')::boolean, false),
    'avancement',         coalesce((p ->> 'avancement')::boolean, false),
    'paiements',          coalesce((p ->> 'paiements')::boolean, false));
$$;

create or replace function public.creer_invitation(p_email text, p_role text, p_permissions jsonb default '{}'::jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_atelier uuid; v_jeton text; v_email text := lower(trim(coalesce(p_email, '')));
begin
  select m.atelier_id into v_atelier from public.membres_atelier m where m.user_id = auth.uid() and m.actif and m.role = 'proprietaire' limit 1;
  if v_atelier is null then raise exception 'Seul le responsable de l''atelier peut inviter des personnes.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse email invalide.'; end if;
  if p_role not in ('gestionnaire', 'collaborateur') then raise exception 'Rôle invalide.'; end if;
  if exists (select 1 from public.membres_atelier m join auth.users u on u.id = m.user_id where m.atelier_id = v_atelier and m.actif and lower(u.email) = v_email) then
    raise exception 'Cette personne fait déjà partie de votre équipe.';
  end if;
  perform public.verifier_quota(v_atelier, 'utilisateurs');
  update public.invitations set statut = 'annulee' where atelier_id = v_atelier and lower(email) = v_email and statut = 'en_attente';
  v_jeton := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.invitations (atelier_id, email, role, permissions, jeton, invite_par)
  values (v_atelier, v_email, p_role, public.permissions_valides(p_permissions), v_jeton, auth.uid());
  return v_jeton;
end $$;

create or replace function public.annuler_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.invitations i set statut = 'annulee'
  where i.id = p_id and i.statut = 'en_attente' and public.role_dans(i.atelier_id) = 'proprietaire';
  if not found then raise exception 'Invitation introuvable.'; end if;
end $$;

-- Informations affichées sur la page d'invitation (accessible avant connexion, avec le jeton secret)
create or replace function public.invitation_infos(p_jeton text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations; v_nom text; v_loc text; v_dom text;
begin
  select * into i from public.invitations where jeton = p_jeton;
  if not found then return jsonb_build_object('valide', false, 'raison', 'inconnue'); end if;
  select nom into v_nom from public.ateliers where id = i.atelier_id;
  v_loc := split_part(i.email, '@', 1); v_dom := split_part(i.email, '@', 2);
  if i.statut <> 'en_attente' then return jsonb_build_object('valide', false, 'raison', i.statut, 'atelier', v_nom); end if;
  if i.expire_le < now() then return jsonb_build_object('valide', false, 'raison', 'expiree', 'atelier', v_nom); end if;
  return jsonb_build_object('valide', true, 'atelier', v_nom, 'role', i.role, 'email_indice', left(v_loc, 1) || '***@' || v_dom);
end $$;
grant execute on function public.invitation_infos(text) to anon, authenticated;

create or replace function public.accepter_invitation(p_jeton text)
returns uuid language plpgsql security definer set search_path = public as $$
declare i public.invitations; v_user uuid := auth.uid(); v_email text;
begin
  if v_user is null then raise exception 'Connectez-vous pour accepter l''invitation.'; end if;
  select * into i from public.invitations where jeton = p_jeton for update;
  if not found or i.statut <> 'en_attente' then raise exception 'Cette invitation n''est plus valide.'; end if;
  if i.expire_le < now() then raise exception 'Cette invitation a expiré. Demandez-en une nouvelle au responsable de l''atelier.'; end if;
  select lower(email) into v_email from auth.users where id = v_user;
  if v_email is distinct from lower(i.email) then raise exception 'Cette invitation est destinée à une autre adresse email. Connectez-vous avec l''adresse invitée.'; end if;
  if exists (select 1 from public.membres_atelier m where m.user_id = v_user and m.actif) then raise exception 'Vous faites déjà partie d''un atelier.'; end if;
  insert into public.membres_atelier (atelier_id, user_id, role, permissions) values (i.atelier_id, v_user, i.role, i.permissions)
  on conflict (atelier_id, user_id) do update set actif = true, role = excluded.role, permissions = excluded.permissions;
  update public.invitations set statut = 'acceptee', accepte_par = v_user, accepte_le = now() where id = i.id;
  return i.atelier_id;
end $$;

-- ---------- Gestion de l'équipe ----------
create or replace function public.liste_equipe()
returns table (membre_id uuid, user_id uuid, nom text, email text, telephone text, role text, actif boolean, permissions jsonb, cree_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_atelier uuid; v_gest boolean;
begin
  select mm.atelier_id into v_atelier from public.membres_atelier mm where mm.user_id = auth.uid() and mm.actif limit 1;
  if v_atelier is null then raise exception 'Aucun atelier rattaché à ce compte.'; end if;
  v_gest := public.est_gestionnaire(v_atelier);
  return query
  select m.id, m.user_id, p.nom_complet, case when v_gest then u.email::text end, case when v_gest then p.telephone end, m.role, m.actif, m.permissions, m.cree_le
  from public.membres_atelier m join public.profils p on p.id = m.user_id join auth.users u on u.id = m.user_id
  where m.atelier_id = v_atelier
  order by case m.role when 'proprietaire' then 0 when 'gestionnaire' then 1 else 2 end, m.cree_le;
end $$;

create or replace function public.modifier_membre(p_membre uuid, p_role text, p_permissions jsonb, p_actif boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v public.membres_atelier;
begin
  select * into v from public.membres_atelier where id = p_membre;
  if not found then raise exception 'Membre introuvable.'; end if;
  if public.role_dans(v.atelier_id) is distinct from 'proprietaire' then raise exception 'Seul le responsable de l''atelier peut gérer l''équipe.'; end if;
  if v.role = 'proprietaire' then raise exception 'Le responsable de l''atelier ne peut pas être modifié.'; end if;
  if p_role not in ('gestionnaire', 'collaborateur') then raise exception 'Rôle invalide.'; end if;
  if p_actif and not v.actif then perform public.verifier_quota(v.atelier_id, 'utilisateurs'); end if;
  update public.membres_atelier set role = p_role, permissions = public.permissions_valides(p_permissions), actif = p_actif where id = p_membre;
end $$;

revoke all on function public.creer_invitation(text, text, jsonb), public.annuler_invitation(uuid), public.accepter_invitation(text),
  public.liste_equipe(), public.modifier_membre(uuid, text, jsonb, boolean) from public, anon;
grant execute on function public.creer_invitation(text, text, jsonb), public.annuler_invitation(uuid), public.accepter_invitation(text),
  public.liste_equipe(), public.modifier_membre(uuid, text, jsonb, boolean) to authenticated;

-- ---------- Droits d'écriture appliqués par la base ----------
-- Clients et mesures
drop policy if exists clients_insertion on public.clients;
create policy clients_insertion on public.clients for insert to authenticated with check (public.a_permission(atelier_id, 'clients_ecriture'));
drop policy if exists clients_modification on public.clients;
create policy clients_modification on public.clients for update to authenticated
  using (public.a_permission(atelier_id, 'clients_ecriture')) with check (public.a_permission(atelier_id, 'clients_ecriture'));
drop policy if exists mesures_insertion on public.fiches_mesures;
create policy mesures_insertion on public.fiches_mesures for insert to authenticated with check (public.a_permission(atelier_id, 'clients_ecriture'));

-- Commandes, vêtements, tissus et modèles
drop policy if exists commandes_insertion on public.commandes;
create policy commandes_insertion on public.commandes for insert to authenticated with check (public.a_permission(atelier_id, 'commandes_ecriture'));
drop policy if exists commandes_modification on public.commandes;
create policy commandes_modification on public.commandes for update to authenticated
  using (public.a_permission(atelier_id, 'commandes_ecriture') or public.a_permission(atelier_id, 'avancement'))
  with check (public.a_permission(atelier_id, 'commandes_ecriture') or public.a_permission(atelier_id, 'avancement'));
drop policy if exists vetements_insertion on public.vetements;
create policy vetements_insertion on public.vetements for insert to authenticated with check (public.a_permission(atelier_id, 'commandes_ecriture'));
drop policy if exists vetements_modification on public.vetements;
create policy vetements_modification on public.vetements for update to authenticated
  using (public.a_permission(atelier_id, 'commandes_ecriture') or public.a_permission(atelier_id, 'avancement'))
  with check (public.a_permission(atelier_id, 'commandes_ecriture') or public.a_permission(atelier_id, 'avancement'));
drop policy if exists vetements_suppression on public.vetements;
create policy vetements_suppression on public.vetements for delete to authenticated using (public.a_permission(atelier_id, 'commandes_ecriture'));
drop policy if exists elements_insertion on public.commande_elements;
create policy elements_insertion on public.commande_elements for insert to authenticated with check (public.a_permission(atelier_id, 'commandes_ecriture'));
drop policy if exists elements_suppression on public.commande_elements;
create policy elements_suppression on public.commande_elements for delete to authenticated using (public.a_permission(atelier_id, 'commandes_ecriture'));

-- Un membre limité à l'avancement ne peut changer que le statut
create or replace function public.limiter_maj_commande()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.a_permission(new.atelier_id, 'commandes_ecriture')
     and (to_jsonb(new) - 'statut' - 'livree_le' - 'annulee_le' - 'modifie_le') is distinct from (to_jsonb(old) - 'statut' - 'livree_le' - 'annulee_le' - 'modifie_le') then
    raise exception 'Votre rôle permet uniquement de faire avancer les commandes (changer leur statut).';
  end if;
  return new;
end $$;
drop trigger if exists trg_commandes_limiter on public.commandes;
create trigger trg_commandes_limiter before update on public.commandes for each row execute function public.limiter_maj_commande();

create or replace function public.limiter_maj_vetement()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.a_permission(new.atelier_id, 'commandes_ecriture')
     and (to_jsonb(new) - 'statut') is distinct from (to_jsonb(old) - 'statut') then
    raise exception 'Votre rôle permet uniquement de faire avancer les commandes (changer leur statut).';
  end if;
  return new;
end $$;
drop trigger if exists trg_vetements_limiter on public.vetements;
create trigger trg_vetements_limiter before update on public.vetements for each row execute function public.limiter_maj_vetement();

-- Paiements : lecture et saisie réservées aux membres autorisés
drop policy if exists paiements_lecture on public.paiements;
create policy paiements_lecture on public.paiements for select to authenticated using (public.a_permission(atelier_id, 'paiements'));
drop policy if exists paiements_insertion on public.paiements;
create policy paiements_insertion on public.paiements for insert to authenticated with check (public.a_permission(atelier_id, 'paiements'));
