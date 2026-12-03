-- =====================================================================
-- TIGLA · Migration 002 · Sécurité (RLS) et fonctions (V1)
-- À exécuter APRÈS la migration 001
-- Principe : un utilisateur ne voit que les données des ateliers dont il est membre.
-- =====================================================================

-- Fonctions d'aide (security definer : évitent les boucles de politiques RLS)
create or replace function public.est_membre(p_atelier uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.membres_atelier
    where atelier_id = p_atelier and user_id = auth.uid() and actif
  );
$$;

create or replace function public.role_dans(p_atelier uuid)
returns text language sql stable security definer set search_path = public as $$
  select role from public.membres_atelier
  where atelier_id = p_atelier and user_id = auth.uid() and actif
  limit 1;
$$;

create or replace function public.est_gestionnaire(p_atelier uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.role_dans(p_atelier) in ('proprietaire', 'gestionnaire'), false);
$$;

create or replace function public.partage_atelier_avec(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.membres_atelier moi
    join public.membres_atelier lui on lui.atelier_id = moi.atelier_id
    where moi.user_id = auth.uid() and moi.actif and lui.user_id = p_user and lui.actif
  );
$$;

create or replace function public.est_admin_plateforme()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins_plateforme where user_id = auth.uid());
$$;

-- Activation de la RLS sur toutes les tables
alter table public.profils          enable row level security;
alter table public.ateliers         enable row level security;
alter table public.membres_atelier  enable row level security;
alter table public.admins_plateforme enable row level security; -- aucune politique : inaccessible depuis l'application

-- PROFILS
create policy profils_lecture on public.profils for select to authenticated
  using (id = auth.uid() or public.partage_atelier_avec(id));
create policy profils_insertion on public.profils for insert to authenticated
  with check (id = auth.uid());
create policy profils_modification on public.profils for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ATELIERS (la création passe uniquement par la fonction creer_atelier)
create policy ateliers_lecture on public.ateliers for select to authenticated
  using (public.est_membre(id));
create policy ateliers_modification on public.ateliers for update to authenticated
  using (public.est_gestionnaire(id)) with check (public.est_gestionnaire(id));

-- MEMBRES (les invitations seront ajoutées en V11)
create policy membres_lecture on public.membres_atelier for select to authenticated
  using (public.est_membre(atelier_id));
create policy membres_modification on public.membres_atelier for update to authenticated
  using (public.role_dans(atelier_id) = 'proprietaire' and user_id <> auth.uid())
  with check (public.role_dans(atelier_id) = 'proprietaire' and role <> 'proprietaire');
create policy membres_suppression on public.membres_atelier for delete to authenticated
  using (public.role_dans(atelier_id) = 'proprietaire' and user_id <> auth.uid());

-- Un utilisateur ne peut pas changer le plan ou le statut de son atelier lui-même
create or replace function public.proteger_champs_atelier()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (new.plan is distinct from old.plan or new.statut is distinct from old.statut) then
    raise exception 'Le plan et le statut sont gérés par la plateforme.';
  end if;
  return new;
end $$;
create trigger trg_ateliers_protection before update on public.ateliers
  for each row execute function public.proteger_champs_atelier();

-- Création d'un atelier et du premier membre (responsable)
create or replace function public.creer_atelier(p_nom text, p_type text default 'independant', p_ville text default null, p_telephone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Vous devez être connecté.';
  end if;
  if exists (select 1 from public.membres_atelier where user_id = v_user and actif) then
    raise exception 'Vous avez déjà un atelier.';
  end if;
  if char_length(trim(coalesce(p_nom, ''))) < 2 then
    raise exception 'Le nom de l''atelier doit contenir au moins 2 caractères.';
  end if;
  if p_type not in ('independant', 'atelier') then
    p_type := 'independant';
  end if;

  insert into public.ateliers (nom, type, ville, telephone, cree_par)
  values (trim(p_nom), p_type, nullif(trim(coalesce(p_ville, '')), ''), nullif(trim(coalesce(p_telephone, '')), ''), v_user)
  returning id into v_id;

  insert into public.membres_atelier (atelier_id, user_id, role) values (v_id, v_user, 'proprietaire');
  return v_id;
end $$;

-- Droits d'exécution
revoke all on function public.creer_atelier(text, text, text, text) from public, anon;
grant execute on function public.creer_atelier(text, text, text, text) to authenticated;
grant execute on function public.est_membre(uuid), public.role_dans(uuid), public.est_gestionnaire(uuid),
  public.partage_atelier_avec(uuid), public.est_admin_plateforme() to authenticated;

-- Aucun accès anonyme aux tables
revoke all on public.profils, public.ateliers, public.membres_atelier, public.admins_plateforme from anon;
