-- =====================================================================
-- TIGLA · Migration 004 · Fiches de mesures avec historique (V3)
-- À exécuter APRÈS la migration 003
-- Chaque prise de mesures crée une NOUVELLE fiche datée : l'historique est conservé.
-- =====================================================================

create table if not exists public.fiches_mesures (
  id            uuid primary key default gen_random_uuid(),
  atelier_id    uuid not null references public.ateliers(id) on delete cascade,
  client_id     uuid not null references public.clients(id) on delete cascade,
  modele        text not null check (modele in ('femme', 'homme', 'enfant', 'personnalise')),
  -- Mesures standard : { "poitrine": 92.5, "taille": 74, ... } (en centimètres)
  mesures       jsonb not null default '{}'::jsonb check (jsonb_typeof(mesures) = 'object'),
  -- Mesures ajoutées librement : [ { "label": "Tour de tête", "valeur": 56 } ]
  champs_perso  jsonb not null default '[]'::jsonb check (jsonb_typeof(champs_perso) = 'array'),
  unite         text not null default 'cm' check (unite in ('cm')),
  prise_le      date not null default current_date,
  note          text,
  cree_par      uuid default auth.uid() references auth.users(id) on delete set null,
  cree_le       timestamptz not null default now()
);

create index if not exists idx_fiches_mesures_client
  on public.fiches_mesures(client_id, prise_le desc, cree_le desc);
create index if not exists idx_fiches_mesures_atelier on public.fiches_mesures(atelier_id);

-- La fiche doit appartenir au même atelier que le client
create or replace function public.verifier_fiche_mesures()
returns trigger language plpgsql as $$
declare v_atelier uuid;
begin
  select atelier_id into v_atelier from public.clients where id = new.client_id;
  if v_atelier is null or v_atelier <> new.atelier_id then
    raise exception 'Le client n''appartient pas à cet atelier.';
  end if;
  return new;
end $$;

create trigger trg_fiches_mesures_verif before insert on public.fiches_mesures
  for each row execute function public.verifier_fiche_mesures();

alter table public.fiches_mesures enable row level security;

create policy mesures_lecture on public.fiches_mesures for select to authenticated
  using (public.est_membre(atelier_id));
create policy mesures_insertion on public.fiches_mesures for insert to authenticated
  with check (public.est_membre(atelier_id));
-- Pas de politique de modification : une fiche enregistrée n'est jamais réécrite (historique fiable).
create policy mesures_suppression on public.fiches_mesures for delete to authenticated
  using (public.est_gestionnaire(atelier_id));

revoke all on public.fiches_mesures from anon;
