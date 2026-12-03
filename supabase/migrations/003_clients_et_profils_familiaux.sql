-- =====================================================================
-- TIGLA · Migration 003 · Clients et profils familiaux (V2)
-- À exécuter APRÈS les migrations 001 et 002
-- =====================================================================

create table if not exists public.clients (
  id                   uuid primary key default gen_random_uuid(),
  atelier_id           uuid not null references public.ateliers(id) on delete cascade,
  -- Profil secondaire (conjoint, enfant...) : pointe vers le client principal (payeur / interlocuteur)
  client_principal_id  uuid references public.clients(id),
  relation             text check (relation in ('conjoint', 'enfant', 'parent', 'frere_soeur', 'autre')),
  nom                  text not null check (char_length(trim(nom)) >= 1),
  prenom               text not null check (char_length(trim(prenom)) >= 1),
  categorie            text not null default 'femme' check (categorie in ('femme', 'homme', 'enfant')),
  telephone            text,
  -- Clé de comparaison : les 8 derniers chiffres du numéro (ignore +226, espaces, tirets)
  telephone_cle        text generated always as (
    case when char_length(regexp_replace(coalesce(telephone, ''), '\D', '', 'g')) >= 8
         then right(regexp_replace(telephone, '\D', '', 'g'), 8) end
  ) stored,
  adresse              text,
  photo_url            text,
  observations         text,
  archive_le           timestamptz,
  cree_par             uuid default auth.uid() references auth.users(id) on delete set null,
  cree_le              timestamptz not null default now(),
  modifie_le           timestamptz not null default now(),
  check (client_principal_id is null or client_principal_id <> id)
);

create index if not exists idx_clients_atelier on public.clients(atelier_id, nom, prenom);
create index if not exists idx_clients_principal on public.clients(client_principal_id);
create index if not exists idx_clients_telephone on public.clients(atelier_id, telephone_cle);

-- Garde-fou anti-doublon : un même numéro ne peut identifier qu'un seul client principal actif par atelier.
-- (Un conjoint ou un enfant qui partage le numéro est enregistré comme profil secondaire.)
create unique index if not exists uq_clients_principal_telephone
  on public.clients(atelier_id, telephone_cle)
  where client_principal_id is null and archive_le is null and telephone_cle is not null;

create trigger trg_clients_maj before update on public.clients
  for each row execute function public.maj_modifie_le();

-- Cohérence des profils familiaux
create or replace function public.verifier_client_principal()
returns trigger language plpgsql as $$
declare v record;
begin
  if new.client_principal_id is not null then
    select atelier_id, client_principal_id into v from public.clients where id = new.client_principal_id;
    if not found or v.atelier_id <> new.atelier_id then
      raise exception 'Le client principal doit appartenir au même atelier.';
    end if;
    if v.client_principal_id is not null then
      raise exception 'Un proche ne peut pas être le client principal d''un autre profil.';
    end if;
  end if;
  return new;
end $$;

create trigger trg_clients_verif before insert or update on public.clients
  for each row execute function public.verifier_client_principal();

-- Sécurité : chaque atelier ne voit que ses clients
alter table public.clients enable row level security;

create policy clients_lecture on public.clients for select to authenticated
  using (public.est_membre(atelier_id));
create policy clients_insertion on public.clients for insert to authenticated
  with check (public.est_membre(atelier_id));
create policy clients_modification on public.clients for update to authenticated
  using (public.est_membre(atelier_id)) with check (public.est_membre(atelier_id));
create policy clients_suppression on public.clients for delete to authenticated
  using (public.est_gestionnaire(atelier_id));

revoke all on public.clients from anon;
