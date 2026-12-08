-- =====================================================================
-- TIGLA · Migration 005 · Correctif : droits d'accès API + création d'atelier idempotente
-- Sans danger : peut être exécuté plusieurs fois, à n'importe quel moment.
-- Corrige le cas « atelier créé mais impossible d'y accéder ».
-- =====================================================================

-- 1. Droits d'accès à l'API (la RLS continue de limiter chaque utilisateur à son atelier)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profils, public.ateliers, public.membres_atelier to authenticated;
grant all on public.profils, public.ateliers, public.membres_atelier, public.admins_plateforme to service_role;

do $$
begin
  if to_regclass('public.clients') is not null then
    execute 'grant select, insert, update, delete on public.clients to authenticated';
    execute 'grant all on public.clients to service_role';
  end if;
  if to_regclass('public.fiches_mesures') is not null then
    execute 'grant select, insert, update, delete on public.fiches_mesures to authenticated';
    execute 'grant all on public.fiches_mesures to service_role';
  end if;
end $$;

grant execute on function public.est_membre(uuid), public.role_dans(uuid), public.est_gestionnaire(uuid),
  public.partage_atelier_avec(uuid), public.est_admin_plateforme() to authenticated;

-- 2. Politiques de sécurité des tables de base (recréées proprement)
alter table public.profils         enable row level security;
alter table public.ateliers        enable row level security;
alter table public.membres_atelier enable row level security;

drop policy if exists profils_lecture on public.profils;
create policy profils_lecture on public.profils for select to authenticated
  using (id = auth.uid() or public.partage_atelier_avec(id));
drop policy if exists profils_insertion on public.profils;
create policy profils_insertion on public.profils for insert to authenticated
  with check (id = auth.uid());
drop policy if exists profils_modification on public.profils;
create policy profils_modification on public.profils for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists ateliers_lecture on public.ateliers;
create policy ateliers_lecture on public.ateliers for select to authenticated
  using (public.est_membre(id));
drop policy if exists ateliers_modification on public.ateliers;
create policy ateliers_modification on public.ateliers for update to authenticated
  using (public.est_gestionnaire(id)) with check (public.est_gestionnaire(id));

drop policy if exists membres_lecture on public.membres_atelier;
create policy membres_lecture on public.membres_atelier for select to authenticated
  using (public.est_membre(atelier_id));
drop policy if exists membres_modification on public.membres_atelier;
create policy membres_modification on public.membres_atelier for update to authenticated
  using (public.role_dans(atelier_id) = 'proprietaire' and user_id <> auth.uid())
  with check (public.role_dans(atelier_id) = 'proprietaire' and role <> 'proprietaire');
drop policy if exists membres_suppression on public.membres_atelier;
create policy membres_suppression on public.membres_atelier for delete to authenticated
  using (public.role_dans(atelier_id) = 'proprietaire' and user_id <> auth.uid());

-- 3. Création d'atelier idempotente : si l'utilisateur a déjà un atelier, on le lui renvoie
--    au lieu d'afficher une erreur.
create or replace function public.creer_atelier(p_nom text, p_type text default 'independant', p_ville text default null, p_telephone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Vous devez être connecté.';
  end if;

  select atelier_id into v_id from public.membres_atelier where user_id = v_user and actif limit 1;
  if found then
    return v_id;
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

revoke all on function public.creer_atelier(text, text, text, text) from public, anon;
grant execute on function public.creer_atelier(text, text, text, text) to authenticated;

-- 4. Vérification : affiche les ateliers existants et leur responsable
select u.email, a.nom as atelier, m.role, m.actif, a.cree_le
from public.membres_atelier m
join public.ateliers a on a.id = m.atelier_id
join auth.users u on u.id = m.user_id
order by a.cree_le desc;
