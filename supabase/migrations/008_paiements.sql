-- =====================================================================
-- TIGLA · Migration 008 · Paiements, soldes et reçus (V5)
-- À exécuter APRÈS la migration 007. Réexécutable sans danger.
-- Règles : Solde restant = Prix total − paiements reçus (hors paiements annulés).
-- Un paiement enregistré n'est jamais modifié ni supprimé : on l'annule avec un motif.
-- =====================================================================

alter table public.ateliers add column if not exists prochain_recu integer not null default 1;

create table if not exists public.paiements (
  id                     uuid primary key default gen_random_uuid(),
  atelier_id             uuid not null references public.ateliers(id) on delete cascade,
  commande_id            uuid not null references public.commandes(id),
  numero_recu            text not null,
  montant                bigint not null check (montant > 0),                       -- en FCFA
  mode                   text not null check (mode in ('especes', 'mobile_money', 'virement', 'autre')),
  nature                 text not null default 'versement' check (nature in ('avance', 'versement', 'solde')),
  paye_le                date not null default current_date,
  reference_transaction  text,
  note                   text,
  annule_le              timestamptz,
  annule_motif           text,
  annule_par             uuid references public.profils(id) on delete set null,
  cree_par               uuid default auth.uid() references public.profils(id) on delete set null,
  cree_le                timestamptz not null default now(),
  unique (atelier_id, numero_recu)
);
create index if not exists idx_paiements_commande on public.paiements(commande_id);
create index if not exists idx_paiements_atelier_date on public.paiements(atelier_id, paye_le desc);

-- Contrôles et numéro de reçu à l'enregistrement d'un paiement
create or replace function public.preparer_paiement()
returns trigger language plpgsql security definer set search_path = public as $$
declare v record; v_paye bigint; v_num integer;
begin
  select atelier_id, prix_total, statut into v from public.commandes where id = new.commande_id for update;
  if not found or v.atelier_id <> new.atelier_id then
    raise exception 'La commande n''appartient pas à cet atelier.';
  end if;
  if v.statut = 'annulee' then
    raise exception 'Cette commande est annulée : aucun paiement ne peut être enregistré.';
  end if;
  select coalesce(sum(montant), 0) into v_paye from public.paiements where commande_id = new.commande_id and annule_le is null;
  if v_paye + new.montant > v.prix_total then
    raise exception 'Le paiement dépasse le solde restant de cette commande.';
  end if;
  update public.ateliers set prochain_recu = prochain_recu + 1 where id = new.atelier_id returning prochain_recu - 1 into v_num;
  new.numero_recu := 'REC-' || lpad(v_num::text, 4, '0');
  return new;
end $$;
drop trigger if exists trg_paiements_preparer on public.paiements;
create trigger trg_paiements_preparer before insert on public.paiements
  for each row execute function public.preparer_paiement();

-- Un paiement enregistré ne peut pas être modifié, seulement annulé
create or replace function public.proteger_paiement()
returns trigger language plpgsql as $$
begin
  if new.montant <> old.montant or new.mode <> old.mode or new.commande_id <> old.commande_id
     or new.atelier_id <> old.atelier_id or new.paye_le <> old.paye_le or new.numero_recu <> old.numero_recu or new.nature <> old.nature then
    raise exception 'Un paiement enregistré ne peut pas être modifié : annulez-le puis saisissez-le à nouveau.';
  end if;
  if old.annule_le is not null and new.annule_le is distinct from old.annule_le then
    raise exception 'Ce paiement est déjà annulé.';
  end if;
  return new;
end $$;
drop trigger if exists trg_paiements_proteger on public.paiements;
create trigger trg_paiements_proteger before update on public.paiements
  for each row execute function public.proteger_paiement();

-- Le prix d'une commande ne peut pas descendre sous les paiements déjà reçus
create or replace function public.verifier_prix_commande()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_paye bigint;
begin
  if new.prix_total is distinct from old.prix_total then
    select coalesce(sum(montant), 0) into v_paye from public.paiements where commande_id = new.id and annule_le is null;
    if new.prix_total < v_paye then
      raise exception 'Le prix ne peut pas être inférieur aux paiements déjà reçus (% FCFA).', v_paye;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_commandes_prix on public.commandes;
create trigger trg_commandes_prix before update on public.commandes
  for each row execute function public.verifier_prix_commande();

-- Historique de la commande : paiements reçus et annulés
create or replace function public.journaliser_paiement()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
    values (new.atelier_id, new.commande_id, auth.uid(), 'paiement', new.mode, new.montant::text);
  elsif new.annule_le is not null and old.annule_le is null then
    insert into public.commande_journal (atelier_id, commande_id, user_id, type, ancien, nouveau)
    values (new.atelier_id, new.commande_id, auth.uid(), 'paiement_annule', new.numero_recu, new.montant::text);
  end if;
  return new;
end $$;
drop trigger if exists trg_paiements_journal on public.paiements;
create trigger trg_paiements_journal after insert or update on public.paiements
  for each row execute function public.journaliser_paiement();

-- Vue pratique : prix, total payé et solde de chaque commande (respecte la sécurité par atelier)
create or replace view public.v_commandes_finance with (security_invoker = true) as
select c.id as commande_id, c.atelier_id, c.reference, c.statut, c.priorite, c.date_livraison_prevue,
       c.prix_total, c.client_id, cl.prenom, cl.nom,
       coalesce(sum(p.montant) filter (where p.annule_le is null), 0)::bigint as total_paye,
       (c.prix_total - coalesce(sum(p.montant) filter (where p.annule_le is null), 0))::bigint as solde,
       (count(p.id) filter (where p.annule_le is null))::int as nb_paiements
from public.commandes c
join public.clients cl on cl.id = c.client_id
left join public.paiements p on p.commande_id = c.id
group by c.id, cl.id;

-- Sécurité
alter table public.paiements enable row level security;
drop policy if exists paiements_lecture on public.paiements;
create policy paiements_lecture on public.paiements for select to authenticated using (public.est_membre(atelier_id));
drop policy if exists paiements_insertion on public.paiements;
create policy paiements_insertion on public.paiements for insert to authenticated with check (public.est_membre(atelier_id));
-- Seuls le responsable et les gestionnaires peuvent annuler un paiement
drop policy if exists paiements_annulation on public.paiements;
create policy paiements_annulation on public.paiements for update to authenticated
  using (public.est_gestionnaire(atelier_id)) with check (public.est_gestionnaire(atelier_id));

grant select, insert, update on public.paiements to authenticated;
grant select on public.v_commandes_finance to authenticated;
grant all on public.paiements, public.v_commandes_finance to service_role;
revoke all on public.paiements, public.v_commandes_finance from anon;
