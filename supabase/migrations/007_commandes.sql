-- =====================================================================
-- TIGLA · Migration 007 · Commandes, vêtements, tissus et modèles, journal (V4)
-- À exécuter APRÈS la migration 006. Réexécutable sans danger pour les parties « if not exists ».
-- =====================================================================

alter table public.ateliers add column if not exists prochain_numero integer not null default 1;

-- COMMANDES : un dossier par commande, rattaché à la personne pour qui l'on coud (le payeur = son client principal)
create table if not exists public.commandes (
  id                      uuid primary key default gen_random_uuid(),
  atelier_id              uuid not null references public.ateliers(id) on delete cascade,
  client_id               uuid not null references public.clients(id),
  reference               text not null,
  statut                  text not null default 'nouvelle' check (statut in
    ('nouvelle', 'attente_confection', 'en_cours', 'attente_essayage', 'retouche', 'prete', 'livree', 'annulee')),
  priorite                text not null default 'normale' check (priorite in ('normale', 'haute', 'urgente')),
  date_reception          date not null default current_date,
  date_essayage           date,
  date_livraison_prevue   date,
  prix_total              bigint not null default 0 check (prix_total >= 0),   -- en FCFA
  observations            text,
  livree_le               timestamptz,
  annulee_le              timestamptz,
  archive_le              timestamptz,
  cree_par                uuid default auth.uid() references public.profils(id) on delete set null,
  cree_le                 timestamptz not null default now(),
  modifie_le              timestamptz not null default now(),
  unique (atelier_id, reference)
);
create index if not exists idx_commandes_atelier_statut on public.commandes(atelier_id, statut, date_livraison_prevue);
create index if not exists idx_commandes_client on public.commandes(client_id);

-- VÊTEMENTS d'une commande, avec un suivi distinct si besoin
create table if not exists public.vetements (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  commande_id  uuid not null references public.commandes(id) on delete cascade,
  type         text not null default 'autre' check (type in
    ('robe', 'chemise', 'pantalon', 'boubou', 'jupe', 'haut', 'ensemble', 'costume', 'autre')),
  libelle      text,
  statut       text not null default 'nouvelle' check (statut in
    ('nouvelle', 'attente_confection', 'en_cours', 'attente_essayage', 'retouche', 'prete', 'livree', 'annulee')),
  cree_le      timestamptz not null default now()
);
create index if not exists idx_vetements_commande on public.vetements(commande_id);

-- TISSUS ET MODÈLES : une ligne par photo / élément
create table if not exists public.commande_elements (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  commande_id  uuid not null references public.commandes(id) on delete cascade,
  type         text not null check (type in ('tissu', 'modele')),
  chemin       text,                       -- chemin de la photo dans le stockage (bucket « medias »)
  couleur      text,
  description  text,                       -- description du tissu, ou instructions pour le modèle
  quantite     text,
  origine      text check (origine in ('client', 'atelier')),
  cree_par     uuid default auth.uid() references public.profils(id) on delete set null,
  cree_le      timestamptz not null default now()
);
create index if not exists idx_elements_commande on public.commande_elements(commande_id);

-- JOURNAL des changements importants (alimenté automatiquement)
create table if not exists public.commande_journal (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  commande_id  uuid not null references public.commandes(id) on delete cascade,
  user_id      uuid references public.profils(id) on delete set null,
  type         text not null,              -- creation | statut | livraison | prix | priorite
  ancien       text,
  nouveau      text,
  cree_le      timestamptz not null default now()
);
create index if not exists idx_journal_commande on public.commande_journal(commande_id, cree_le desc);

-- ---------- Triggers ----------
create or replace function public.attribuer_reference_commande()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_num integer;
begin
  update public.ateliers set prochain_numero = prochain_numero + 1
  where id = new.atelier_id returning prochain_numero - 1 into v_num;
  new.reference := 'TG-' || lpad(v_num::text, 4, '0');
  return new;
end $$;
drop trigger if exists trg_commandes_reference on public.commandes;
create trigger trg_commandes_reference before insert on public.commandes
  for each row execute function public.attribuer_reference_commande();

drop trigger if exists trg_commandes_maj on public.commandes;
create trigger trg_commandes_maj before update on public.commandes
  for each row execute function public.maj_modifie_le();

create or replace function public.verifier_commande()
returns trigger language plpgsql as $$
declare v_atelier uuid;
begin
  select atelier_id into v_atelier from public.clients where id = new.client_id;
  if v_atelier is null or v_atelier <> new.atelier_id then
    raise exception 'Le client n''appartient pas à cet atelier.';
  end if;
  return new;
end $$;
drop trigger if exists trg_commandes_verif on public.commandes;
create trigger trg_commandes_verif before insert on public.commandes
  for each row execute function public.verifier_commande();

create or replace function public.verifier_enfant_commande()
returns trigger language plpgsql as $$
declare v_atelier uuid;
begin
  select atelier_id into v_atelier from public.commandes where id = new.commande_id;
  if v_atelier is null or v_atelier <> new.atelier_id then
    raise exception 'La commande n''appartient pas à cet atelier.';
  end if;
  return new;
end $$;
drop trigger if exists trg_vetements_verif on public.vetements;
create trigger trg_vetements_verif before insert on public.vetements
  for each row execute function public.verifier_enfant_commande();
drop trigger if exists trg_elements_verif on public.commande_elements;
create trigger trg_elements_verif before insert on public.commande_elements
  for each row execute function public.verifier_enfant_commande();

create or replace function public.journaliser_commande()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.commande_journal (atelier_id, commande_id, user_id, type, nouveau)
    values (new.atelier_id, new.id, auth.uid(), 'creation', new.reference);
  else
    if new.statut is distinct from old.statut then
      insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
      values (new.atelier_id, new.id, auth.uid(), 'statut', old.statut, new.statut);
    end if;
    if new.date_livraison_prevue is distinct from old.date_livraison_prevue then
      insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
      values (new.atelier_id, new.id, auth.uid(), 'livraison', old.date_livraison_prevue::text, new.date_livraison_prevue::text);
    end if;
    if new.prix_total is distinct from old.prix_total then
      insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
      values (new.atelier_id, new.id, auth.uid(), 'prix', old.prix_total::text, new.prix_total::text);
    end if;
    if new.priorite is distinct from old.priorite then
      insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
      values (new.atelier_id, new.id, auth.uid(), 'priorite', old.priorite, new.priorite);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_commandes_journal on public.commandes;
create trigger trg_commandes_journal after insert or update on public.commandes
  for each row execute function public.journaliser_commande();

-- ---------- Sécurité : chaque atelier ne voit que ses commandes ----------
alter table public.commandes         enable row level security;
alter table public.vetements         enable row level security;
alter table public.commande_elements enable row level security;
alter table public.commande_journal  enable row level security;

drop policy if exists commandes_lecture on public.commandes;
create policy commandes_lecture on public.commandes for select to authenticated using (public.est_membre(atelier_id));
drop policy if exists commandes_insertion on public.commandes;
create policy commandes_insertion on public.commandes for insert to authenticated with check (public.est_membre(atelier_id));
drop policy if exists commandes_modification on public.commandes;
create policy commandes_modification on public.commandes for update to authenticated
  using (public.est_membre(atelier_id)) with check (public.est_membre(atelier_id));
drop policy if exists commandes_suppression on public.commandes;
create policy commandes_suppression on public.commandes for delete to authenticated using (public.est_gestionnaire(atelier_id));

drop policy if exists vetements_lecture on public.vetements;
create policy vetements_lecture on public.vetements for select to authenticated using (public.est_membre(atelier_id));
drop policy if exists vetements_insertion on public.vetements;
create policy vetements_insertion on public.vetements for insert to authenticated with check (public.est_membre(atelier_id));
drop policy if exists vetements_modification on public.vetements;
create policy vetements_modification on public.vetements for update to authenticated
  using (public.est_membre(atelier_id)) with check (public.est_membre(atelier_id));
drop policy if exists vetements_suppression on public.vetements;
create policy vetements_suppression on public.vetements for delete to authenticated using (public.est_membre(atelier_id));

drop policy if exists elements_lecture on public.commande_elements;
create policy elements_lecture on public.commande_elements for select to authenticated using (public.est_membre(atelier_id));
drop policy if exists elements_insertion on public.commande_elements;
create policy elements_insertion on public.commande_elements for insert to authenticated with check (public.est_membre(atelier_id));
drop policy if exists elements_suppression on public.commande_elements;
create policy elements_suppression on public.commande_elements for delete to authenticated using (public.est_membre(atelier_id));

drop policy if exists journal_lecture on public.commande_journal;
create policy journal_lecture on public.commande_journal for select to authenticated using (public.est_membre(atelier_id));

grant select, insert, update, delete on public.commandes, public.vetements, public.commande_elements to authenticated;
grant select on public.commande_journal to authenticated;
grant all on public.commandes, public.vetements, public.commande_elements, public.commande_journal to service_role;
revoke all on public.commandes, public.vetements, public.commande_elements, public.commande_journal from anon;

-- ---------- Photos des tissus et modèles : bucket PRIVÉ « medias » ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medias', 'medias', false, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- Chemin attendu : ateliers/<id_atelier>/commandes/<id_commande>/<fichier>
create or replace function public.chemin_media_membre(p_name text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_parts text[] := string_to_array(p_name, '/');
begin
  if v_parts[1] = 'ateliers' then
    return public.est_membre(v_parts[2]::uuid);
  end if;
  return false;
exception when others then
  return false;
end $$;
grant execute on function public.chemin_media_membre(text) to authenticated;

drop policy if exists medias_lecture on storage.objects;
create policy medias_lecture on storage.objects for select to authenticated
  using (bucket_id = 'medias' and public.chemin_media_membre(name));
drop policy if exists medias_insertion on storage.objects;
create policy medias_insertion on storage.objects for insert to authenticated
  with check (bucket_id = 'medias' and public.chemin_media_membre(name));
drop policy if exists medias_suppression on storage.objects;
create policy medias_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'medias' and public.chemin_media_membre(name));
