-- =====================================================================
-- TIGLA · Migration 012 · Abonnements, formules et quotas (V9)
-- À exécuter APRÈS la migration 011. Réexécutable sans danger.
-- Les tarifs et limites ci-dessous sont des valeurs de départ À VALIDER avec le promoteur :
-- ils se modifient ensuite dans la table « formules » (et depuis l'espace administrateur en V10).
-- =====================================================================

create table if not exists public.formules (
  code                  text primary key check (code in ('decouverte', 'professionnelle', 'atelier')),
  nom                   text not null,
  description           text,
  ordre                 integer not null,
  prix_mensuel          bigint check (prix_mensuel is null or prix_mensuel >= 0),       -- FCFA ; null = tarif à définir
  prix_trimestriel      bigint check (prix_trimestriel is null or prix_trimestriel >= 0),
  prix_annuel           bigint check (prix_annuel is null or prix_annuel >= 0),
  max_clients           integer,        -- clients actifs ; null = illimité
  max_commandes_mois    integer,        -- commandes créées par mois
  max_photos            integer,        -- photos de tissus et modèles
  max_utilisateurs      integer,
  fonctionnalites       jsonb not null default '{}'::jsonb,
  actif                 boolean not null default true
);

insert into public.formules (code, nom, description, ordre, max_clients, max_commandes_mois, max_photos, max_utilisateurs, fonctionnalites) values
  ('decouverte',      'Découverte',      'Pour démarrer : fiches clients, mesures, tissus et modèles.',                    1, 15,   20,   40,    1,  '{"calendrier": false, "paiements": false, "notifications": false}'),
  ('professionnelle', 'Professionnelle', 'Pour le couturier actif : calendrier, paiements, notifications et historique.',  2, 300,  300,  3000,  1,  '{"calendrier": true,  "paiements": true,  "notifications": true}'),
  ('atelier',         'Atelier',         'Pour une équipe : plusieurs utilisateurs, rôles et suivi de production.',        3, 2000, null, 20000, 10, '{"calendrier": true,  "paiements": true,  "notifications": true}')
on conflict (code) do nothing;

create table if not exists public.abonnements (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null unique references public.ateliers(id) on delete cascade,
  formule      text not null references public.formules(code),
  periodicite  text check (periodicite in ('mensuel', 'trimestriel', 'annuel')),
  statut       text not null default 'essai' check (statut in ('essai', 'actif', 'expire', 'suspendu', 'annule')),
  debut        date not null default current_date,
  fin          date,                          -- null = sans échéance (formule Découverte)
  essai_fin    date,
  cree_le      timestamptz not null default now(),
  modifie_le   timestamptz not null default now()
);
drop trigger if exists trg_abonnements_maj on public.abonnements;
create trigger trg_abonnements_maj before update on public.abonnements for each row execute function public.maj_modifie_le();

-- Historique des règlements d'abonnement (une demande « en_attente » devient « confirme » quand le paiement est reçu)
create table if not exists public.abonnement_paiements (
  id             uuid primary key default gen_random_uuid(),
  atelier_id     uuid not null references public.ateliers(id) on delete cascade,
  formule        text not null references public.formules(code),
  periodicite    text not null check (periodicite in ('mensuel', 'trimestriel', 'annuel')),
  montant        bigint not null default 0,
  mode           text,
  reference      text,
  statut         text not null default 'en_attente' check (statut in ('en_attente', 'confirme', 'echoue', 'annule')),
  periode_debut  date,
  periode_fin    date,
  demande_par    uuid default auth.uid() references public.profils(id) on delete set null,
  cree_le        timestamptz not null default now(),
  confirme_le    timestamptz
);
create index if not exists idx_abo_paiements_atelier on public.abonnement_paiements(atelier_id, cree_le desc);

-- Période d'essai offerte à chaque nouvel atelier : 30 jours en formule Professionnelle
create or replace function public.creer_abonnement_essai()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.abonnements (atelier_id, formule, statut, debut, fin, essai_fin)
  values (new.id, 'professionnelle', 'essai', current_date, current_date + 30, current_date + 30)
  on conflict (atelier_id) do nothing;
  return new;
end $$;
drop trigger if exists trg_ateliers_essai on public.ateliers;
create trigger trg_ateliers_essai after insert on public.ateliers for each row execute function public.creer_abonnement_essai();

-- Ateliers déjà existants : 30 jours d'essai à partir d'aujourd'hui
insert into public.abonnements (atelier_id, formule, statut, debut, fin, essai_fin)
select id, 'professionnelle', 'essai', current_date, current_date + 30, current_date + 30 from public.ateliers
on conflict (atelier_id) do nothing;

-- Formule réellement applicable aujourd'hui (une formule expirée ou suspendue retombe sur Découverte)
create or replace function public.formule_effective(p_atelier uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when a.statut in ('essai', 'actif') and (a.fin is null or a.fin >= current_date) then a.formule else 'decouverte' end
    from public.abonnements a where a.atelier_id = p_atelier
  ), 'decouverte');
$$;

-- Contrôle des limites de la formule
create or replace function public.verifier_quota(p_atelier uuid, p_ressource text)
returns void language plpgsql security definer set search_path = public as $$
declare f public.formules; v_n bigint;
begin
  select * into f from public.formules where code = public.formule_effective(p_atelier);
  if not found then return; end if;
  if p_ressource = 'clients' and f.max_clients is not null then
    select count(*) into v_n from public.clients where atelier_id = p_atelier and archive_le is null;
    if v_n >= f.max_clients then raise exception 'Limite de la formule % atteinte : % clients actifs au maximum. Archivez des clients ou passez à une formule supérieure.', f.nom, f.max_clients; end if;
  elsif p_ressource = 'commandes' and f.max_commandes_mois is not null then
    select count(*) into v_n from public.commandes where atelier_id = p_atelier and cree_le >= date_trunc('month', now());
    if v_n >= f.max_commandes_mois then raise exception 'Limite de la formule % atteinte : % commandes par mois au maximum. Passez à une formule supérieure pour en créer davantage.', f.nom, f.max_commandes_mois; end if;
  elsif p_ressource = 'photos' and f.max_photos is not null then
    select count(*) into v_n from public.commande_elements where atelier_id = p_atelier and chemin is not null;
    if v_n >= f.max_photos then raise exception 'Limite de la formule % atteinte : % photos au maximum. Passez à une formule supérieure pour en ajouter.', f.nom, f.max_photos; end if;
  elsif p_ressource = 'utilisateurs' and f.max_utilisateurs is not null then
    select count(*) into v_n from public.membres_atelier where atelier_id = p_atelier and actif;
    if v_n >= f.max_utilisateurs then raise exception 'Limite de la formule % atteinte : % utilisateur(s) au maximum. Passez à la formule Atelier pour inviter votre équipe.', f.nom, f.max_utilisateurs; end if;
  end if;
end $$;

create or replace function public.trg_quota() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'clients' then perform public.verifier_quota(new.atelier_id, 'clients');
  elsif tg_table_name = 'commandes' then perform public.verifier_quota(new.atelier_id, 'commandes');
  elsif tg_table_name = 'commande_elements' then if new.chemin is not null then perform public.verifier_quota(new.atelier_id, 'photos'); end if;
  elsif tg_table_name = 'membres_atelier' then perform public.verifier_quota(new.atelier_id, 'utilisateurs');
  end if;
  return new;
end $$;

drop trigger if exists trg_quota_clients on public.clients;
create trigger trg_quota_clients before insert on public.clients for each row execute function public.trg_quota();
drop trigger if exists trg_quota_commandes on public.commandes;
create trigger trg_quota_commandes before insert on public.commandes for each row execute function public.trg_quota();
drop trigger if exists trg_quota_photos on public.commande_elements;
create trigger trg_quota_photos before insert on public.commande_elements for each row execute function public.trg_quota();
drop trigger if exists trg_quota_membres on public.membres_atelier;
create trigger trg_quota_membres before insert on public.membres_atelier for each row execute function public.trg_quota();

-- Choix d'une formule par le responsable de l'atelier
--   Découverte : appliquée tout de suite (aucune donnée n'est supprimée)
--   Formule payante : crée une demande « en_attente », activée dès réception du règlement
create or replace function public.choisir_formule(p_formule text, p_periodicite text default 'mensuel')
returns text language plpgsql security definer set search_path = public as $$
declare v_atelier uuid; f public.formules; v_montant bigint;
begin
  select atelier_id into v_atelier from public.membres_atelier where user_id = auth.uid() and actif limit 1;
  if v_atelier is null or not public.est_gestionnaire(v_atelier) then
    raise exception 'Seuls le responsable et les gestionnaires peuvent changer de formule.';
  end if;
  select * into f from public.formules where code = p_formule and actif;
  if not found then raise exception 'Formule inconnue.'; end if;

  if p_formule = 'decouverte' then
    update public.abonnements set formule = 'decouverte', periodicite = null, statut = 'actif', debut = current_date, fin = null where atelier_id = v_atelier;
    update public.abonnement_paiements set statut = 'annule' where atelier_id = v_atelier and statut = 'en_attente';
    return 'applique';
  end if;

  if p_periodicite not in ('mensuel', 'trimestriel', 'annuel') then raise exception 'Périodicité invalide.'; end if;
  v_montant := coalesce(case p_periodicite when 'mensuel' then f.prix_mensuel when 'trimestriel' then f.prix_trimestriel else f.prix_annuel end, 0);
  update public.abonnement_paiements set statut = 'annule' where atelier_id = v_atelier and statut = 'en_attente';
  insert into public.abonnement_paiements (atelier_id, formule, periodicite, montant) values (v_atelier, p_formule, p_periodicite, v_montant);
  return 'demande';
end $$;
revoke all on function public.choisir_formule(text, text) from public, anon;
grant execute on function public.choisir_formule(text, text) to authenticated;

-- Activation d'une formule après réception du paiement.
-- Utilisable depuis le SQL Editor (compte propriétaire du projet), par un administrateur de la plateforme ou par le service_role (SaspPay plus tard).
create or replace function public.activer_abonnement(p_paiement uuid, p_mode text default null, p_reference text default null)
returns void language plpgsql security definer set search_path = public as $$
declare p public.abonnement_paiements; a public.abonnements; v_debut date; v_fin date;
begin
  if not (session_user in ('postgres', 'supabase_admin') or auth.role() = 'service_role' or public.est_admin_plateforme()) then
    raise exception 'Action réservée à l''administration de la plateforme.';
  end if;
  select * into p from public.abonnement_paiements where id = p_paiement for update;
  if not found then raise exception 'Demande introuvable.'; end if;
  if p.statut <> 'en_attente' then raise exception 'Cette demande a déjà été traitée (statut : %).', p.statut; end if;
  select * into a from public.abonnements where atelier_id = p.atelier_id;
  -- Renouvellement de la même formule encore active : la nouvelle période s'ajoute à la fin de l'actuelle
  v_debut := case when a.formule = p.formule and a.statut in ('essai', 'actif') and a.fin is not null and a.fin > current_date then a.fin else current_date end;
  v_fin := case p.periodicite when 'mensuel' then v_debut + interval '1 month' when 'trimestriel' then v_debut + interval '3 months' else v_debut + interval '1 year' end;
  update public.abonnement_paiements
    set statut = 'confirme', confirme_le = now(), periode_debut = v_debut, periode_fin = v_fin,
        mode = coalesce(p_mode, mode), reference = coalesce(p_reference, reference)
    where id = p.id;
  update public.abonnements set formule = p.formule, periodicite = p.periodicite, statut = 'actif', debut = v_debut, fin = v_fin, essai_fin = null where atelier_id = p.atelier_id;
end $$;
revoke all on function public.activer_abonnement(uuid, text, text) from public, anon, authenticated;
grant execute on function public.activer_abonnement(uuid, text, text) to service_role;

-- Marque comme expirés les abonnements dont la date est dépassée
create or replace function public.expirer_abonnements()
returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  update public.abonnements set statut = 'expire' where statut in ('essai', 'actif') and fin is not null and fin < current_date;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.expirer_abonnements() from public, anon, authenticated;
grant execute on function public.expirer_abonnements() to service_role;

-- Sécurité : lecture pour les membres, écriture uniquement par les fonctions ci-dessus
alter table public.formules             enable row level security;
alter table public.abonnements          enable row level security;
alter table public.abonnement_paiements enable row level security;

drop policy if exists formules_lecture on public.formules;
create policy formules_lecture on public.formules for select to authenticated using (true);
drop policy if exists abonnements_lecture on public.abonnements;
create policy abonnements_lecture on public.abonnements for select to authenticated using (public.est_membre(atelier_id));
drop policy if exists abo_paiements_lecture on public.abonnement_paiements;
create policy abo_paiements_lecture on public.abonnement_paiements for select to authenticated using (public.est_membre(atelier_id));

grant select on public.formules, public.abonnements, public.abonnement_paiements to authenticated;
grant all on public.formules, public.abonnements, public.abonnement_paiements to service_role;
revoke all on public.formules, public.abonnements, public.abonnement_paiements from anon;
