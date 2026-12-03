-- =====================================================================
-- TIGLA · Migration 001 · Tables de fondation (V1)
-- À exécuter dans Supabase > SQL Editor > New query > Run
-- =====================================================================

-- Fonction utilitaire : met à jour la colonne modifie_le
create or replace function public.maj_modifie_le()
returns trigger language plpgsql as $$
begin
  new.modifie_le = now();
  return new;
end $$;

-- Profils : un profil par compte utilisateur (auth.users)
create table if not exists public.profils (
  id          uuid primary key references auth.users(id) on delete cascade,
  nom_complet text,
  telephone   text,
  cree_le     timestamptz not null default now(),
  modifie_le  timestamptz not null default now()
);
create trigger trg_profils_maj before update on public.profils
  for each row execute function public.maj_modifie_le();

-- Ateliers : l'espace privé d'un couturier indépendant ou d'un atelier
create table if not exists public.ateliers (
  id          uuid primary key default gen_random_uuid(),
  nom         text not null check (char_length(trim(nom)) >= 2),
  type        text not null default 'independant' check (type in ('independant', 'atelier')),
  ville       text,
  telephone   text,
  plan        text not null default 'decouverte' check (plan in ('decouverte', 'professionnelle', 'atelier')),
  statut      text not null default 'actif' check (statut in ('actif', 'suspendu')),
  cree_par    uuid references auth.users(id) on delete set null,
  cree_le     timestamptz not null default now(),
  modifie_le  timestamptz not null default now()
);
create trigger trg_ateliers_maj before update on public.ateliers
  for each row execute function public.maj_modifie_le();

-- Membres d'un atelier, avec leur rôle
create table if not exists public.membres_atelier (
  id          uuid primary key default gen_random_uuid(),
  atelier_id  uuid not null references public.ateliers(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'collaborateur' check (role in ('proprietaire', 'gestionnaire', 'collaborateur')),
  actif       boolean not null default true,
  cree_le     timestamptz not null default now(),
  unique (atelier_id, user_id)
);
create index if not exists idx_membres_user on public.membres_atelier(user_id) where actif;
create index if not exists idx_membres_atelier on public.membres_atelier(atelier_id);

-- Administrateurs de la plateforme TIGLA (utilisés à partir de la V10)
create table if not exists public.admins_plateforme (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cree_le timestamptz not null default now()
);

-- Création automatique du profil à l'inscription
create or replace function public.creer_profil_a_linscription()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profils (id, nom_complet, telephone)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nom_complet', ''),
          nullif(new.raw_user_meta_data->>'telephone', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists trg_auth_nouvel_utilisateur on auth.users;
create trigger trg_auth_nouvel_utilisateur after insert on auth.users
  for each row execute function public.creer_profil_a_linscription();

-- Rattrapage : profils des comptes déjà existants
insert into public.profils (id, nom_complet, telephone)
select u.id, coalesce(u.raw_user_meta_data->>'nom_complet', ''), nullif(u.raw_user_meta_data->>'telephone', '')
from auth.users u
on conflict (id) do nothing;
