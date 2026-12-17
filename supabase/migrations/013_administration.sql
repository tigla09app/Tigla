-- =====================================================================
-- TIGLA · Migration 013 · Espace administrateur de la plateforme (V10)
-- À exécuter APRÈS la migration 012. Réexécutable sans danger.
-- Principe : l'administrateur de la plateforme gère comptes, abonnements, annonces et assistance,
-- mais ne lit JAMAIS les données métier des ateliers (clients, mesures, commandes, paiements) :
-- il ne voit que des informations de gestion (nom de l'atelier, responsable, formule, volumes).
-- Toute action sensible est enregistrée dans le journal d'audit.
-- =====================================================================

alter table public.admins_plateforme add column if not exists role text not null default 'administrateur' check (role in ('administrateur', 'support'));
alter table public.admins_plateforme add column if not exists cree_par uuid references auth.users(id) on delete set null;
alter table public.ateliers add column if not exists motif_suspension text;
alter table public.ateliers add column if not exists suspendu_le timestamptz;

create or replace function public.est_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins_plateforme where user_id = auth.uid() and role = 'administrateur');
$$;
grant execute on function public.est_super_admin() to authenticated;

drop policy if exists admin_ligne_propre on public.admins_plateforme;
create policy admin_ligne_propre on public.admins_plateforme for select to authenticated using (user_id = auth.uid());
grant select on public.admins_plateforme to authenticated;

-- Un administrateur de la plateforme peut changer le statut d'un atelier ; personne d'autre
create or replace function public.proteger_champs_atelier()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.est_admin_plateforme()
     and (new.plan is distinct from old.plan or new.statut is distinct from old.statut
          or new.motif_suspension is distinct from old.motif_suspension or new.suspendu_le is distinct from old.suspendu_le) then
    raise exception 'Le plan et le statut sont gérés par la plateforme.';
  end if;
  return new;
end $$;

-- ---------- Tables ----------
create table if not exists public.journal_audit (
  id           uuid primary key default gen_random_uuid(),
  acteur_id    uuid references auth.users(id) on delete set null,
  acteur_email text,
  action       text not null,
  cible_type   text,
  cible_id     uuid,
  detail       jsonb not null default '{}'::jsonb,
  cree_le      timestamptz not null default now()
);
create index if not exists idx_audit_date on public.journal_audit(cree_le desc);
create index if not exists idx_audit_cible on public.journal_audit(cible_id, cree_le desc);

create table if not exists public.annonces (
  id        uuid primary key default gen_random_uuid(),
  titre     text not null,
  message   text not null,
  type      text not null default 'info' check (type in ('info', 'maintenance', 'nouveaute')),
  actif     boolean not null default true,
  debut     timestamptz not null default now(),
  fin       timestamptz,
  cree_par  uuid references auth.users(id) on delete set null,
  cree_le   timestamptz not null default now()
);

create table if not exists public.parametres_plateforme (
  cle         text primary key,
  valeur      text,
  modifie_le  timestamptz not null default now()
);
insert into public.parametres_plateforme (cle, valeur) values
  ('contact_nom', 'Service client Tiigla'), ('contact_telephone', ''), ('contact_whatsapp', ''), ('contact_email', '')
on conflict (cle) do nothing;

create table if not exists public.assistance (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  user_id      uuid not null references public.profils(id) on delete cascade,
  sujet        text not null check (char_length(trim(sujet)) between 3 and 120),
  message      text not null check (char_length(trim(message)) between 5 and 2000),
  statut       text not null default 'ouverte' check (statut in ('ouverte', 'en_cours', 'resolue')),
  reponse      text,
  repondu_par  uuid references auth.users(id) on delete set null,
  repondu_le   timestamptz,
  cree_le      timestamptz not null default now(),
  modifie_le   timestamptz not null default now()
);
create index if not exists idx_assistance_statut on public.assistance(statut, cree_le desc);
create index if not exists idx_assistance_user on public.assistance(user_id, cree_le desc);

alter table public.journal_audit          enable row level security;   -- aucune politique : lisible seulement via les fonctions admin
alter table public.annonces               enable row level security;
alter table public.parametres_plateforme  enable row level security;
alter table public.assistance             enable row level security;

drop policy if exists annonces_lecture on public.annonces;
create policy annonces_lecture on public.annonces for select to authenticated
  using (actif and debut <= now() and (fin is null or fin >= now()));
drop policy if exists parametres_lecture on public.parametres_plateforme;
create policy parametres_lecture on public.parametres_plateforme for select to authenticated using (true);
drop policy if exists assistance_lecture on public.assistance;
create policy assistance_lecture on public.assistance for select to authenticated using (user_id = auth.uid());
drop policy if exists assistance_insertion on public.assistance;
create policy assistance_insertion on public.assistance for insert to authenticated
  with check (user_id = auth.uid() and public.est_membre(atelier_id));

grant select on public.annonces, public.parametres_plateforme to authenticated;
grant select, insert on public.assistance to authenticated;
grant all on public.journal_audit, public.annonces, public.parametres_plateforme, public.assistance to service_role;
revoke all on public.journal_audit, public.annonces, public.parametres_plateforme, public.assistance from anon;
revoke all on public.journal_audit from authenticated;

-- ---------- Fonctions internes ----------
create or replace function public.admin_garde(p_super boolean default false)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.est_admin_plateforme() then
    raise exception 'Accès réservé à l''administration de la plateforme.';
  end if;
  if p_super and not public.est_super_admin() then
    raise exception 'Action réservée aux administrateurs : le rôle Support ne peut pas la réaliser.';
  end if;
end $$;

create or replace function public.journaliser_admin(p_action text, p_type text, p_cible uuid, p_detail jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.journal_audit (acteur_id, acteur_email, action, cible_type, cible_id, detail)
  values (auth.uid(), (select email::text from auth.users where id = auth.uid()), p_action, p_type, p_cible, coalesce(p_detail, '{}'::jsonb));
end $$;

-- ---------- Tableau de bord ----------
create or replace function public.admin_indicateurs()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return jsonb_build_object(
    'ateliers', (select count(*) from public.ateliers),
    'ateliers_suspendus', (select count(*) from public.ateliers where statut = 'suspendu'),
    'nouveaux_30j', (select count(*) from public.ateliers where cree_le >= now() - interval '30 days'),
    'utilisateurs', (select count(*) from public.membres_atelier where actif),
    'actifs_7j', (select count(distinct u.id) from auth.users u join public.membres_atelier m on m.user_id = u.id where u.last_sign_in_at >= now() - interval '7 days'),
    'abonnements_payants', (select count(*) from public.abonnements where statut = 'actif' and formule <> 'decouverte' and (fin is null or fin >= current_date)),
    'essais', (select count(*) from public.abonnements where statut = 'essai' and fin >= current_date),
    'essais_7j', (select count(*) from public.abonnements where statut = 'essai' and fin between current_date and current_date + 7),
    'expires', (select count(*) from public.abonnements where statut = 'expire' or (statut in ('essai', 'actif') and fin < current_date)),
    'par_formule', (select coalesce(jsonb_object_agg(f, n), '{}'::jsonb) from (
        select case when statut in ('essai', 'actif') and (fin is null or fin >= current_date) then formule else 'decouverte' end as f, count(*) as n
        from public.abonnements group by 1) x),
    'clients', (select count(*) from public.clients),
    'commandes', (select count(*) from public.commandes),
    'commandes_30j', (select count(*) from public.commandes where cree_le >= now() - interval '30 days'),
    'photos', (select count(*) from public.commande_elements where chemin is not null),
    'demandes_attente', (select count(*) from public.abonnement_paiements where statut = 'en_attente'),
    'assistance_ouvertes', (select count(*) from public.assistance where statut <> 'resolue')
  );
end $$;

-- ---------- Ateliers ----------
create or replace function public.admin_ateliers(p_q text default null, p_formule text default null, p_statut text default null, p_limite integer default 25, p_decalage integer default 0)
returns table (id uuid, nom text, ville text, type text, statut text, cree_le timestamptz, proprietaire_nom text, proprietaire_email text,
               formule text, statut_abo text, fin date, nb_clients bigint, nb_commandes bigint, nb_membres bigint, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query
  select a.id, a.nom, a.ville, a.type, a.statut, a.cree_le, p.nom_complet, u.email::text, ab.formule, ab.statut, ab.fin,
         (select count(*) from public.clients c where c.atelier_id = a.id),
         (select count(*) from public.commandes c where c.atelier_id = a.id),
         (select count(*) from public.membres_atelier m where m.atelier_id = a.id and m.actif),
         count(*) over ()
  from public.ateliers a
  left join public.abonnements ab on ab.atelier_id = a.id
  left join lateral (select m.user_id from public.membres_atelier m where m.atelier_id = a.id and m.role = 'proprietaire' order by m.cree_le limit 1) o on true
  left join public.profils p on p.id = o.user_id
  left join auth.users u on u.id = o.user_id
  where (coalesce(p_q, '') = '' or a.nom ilike '%' || p_q || '%' or coalesce(a.ville, '') ilike '%' || p_q || '%'
         or coalesce(p.nom_complet, '') ilike '%' || p_q || '%' or coalesce(u.email::text, '') ilike '%' || p_q || '%')
    and (coalesce(p_formule, '') = '' or ab.formule = p_formule)
    and (coalesce(p_statut, '') = '' or a.statut = p_statut)
  order by a.cree_le desc
  limit least(coalesce(p_limite, 25), 100) offset greatest(coalesce(p_decalage, 0), 0);
end $$;

create or replace function public.admin_atelier(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.admin_garde();
  select jsonb_build_object(
    'atelier', jsonb_build_object('id', a.id, 'nom', a.nom, 'ville', a.ville, 'telephone', a.telephone, 'type', a.type, 'statut', a.statut,
                                  'motif_suspension', a.motif_suspension, 'suspendu_le', a.suspendu_le, 'cree_le', a.cree_le),
    'proprietaire', (select jsonb_build_object('nom', p.nom_complet, 'email', u.email, 'telephone', p.telephone)
                     from public.membres_atelier m join public.profils p on p.id = m.user_id join auth.users u on u.id = m.user_id
                     where m.atelier_id = a.id and m.role = 'proprietaire' order by m.cree_le limit 1),
    'abonnement', (select to_jsonb(ab) from public.abonnements ab where ab.atelier_id = a.id),
    'usage', jsonb_build_object(
      'clients', (select count(*) from public.clients c where c.atelier_id = a.id and c.archive_le is null),
      'commandes_total', (select count(*) from public.commandes c where c.atelier_id = a.id),
      'commandes_mois', (select count(*) from public.commandes c where c.atelier_id = a.id and c.cree_le >= date_trunc('month', now())),
      'photos', (select count(*) from public.commande_elements e where e.atelier_id = a.id and e.chemin is not null),
      'membres', (select count(*) from public.membres_atelier m where m.atelier_id = a.id and m.actif)),
    'paiements_abonnement', (select coalesce(jsonb_agg(to_jsonb(x) order by x.cree_le desc), '[]'::jsonb)
                             from (select id, formule, periodicite, montant, statut, cree_le, periode_fin from public.abonnement_paiements where atelier_id = a.id order by cree_le desc limit 10) x),
    'journal', (select coalesce(jsonb_agg(to_jsonb(j) order by j.cree_le desc), '[]'::jsonb)
                from (select action, detail, acteur_email, cree_le from public.journal_audit where cible_id = a.id order by cree_le desc limit 15) j)
  ) into r from public.ateliers a where a.id = p_id;
  if r is null then raise exception 'Atelier introuvable.'; end if;
  return r;
end $$;

create or replace function public.admin_suspendre(p_id uuid, p_suspendre boolean, p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  if p_suspendre and char_length(trim(coalesce(p_motif, ''))) < 3 then raise exception 'Indiquez le motif de la suspension.'; end if;
  update public.ateliers set statut = case when p_suspendre then 'suspendu' else 'actif' end,
         motif_suspension = case when p_suspendre then trim(p_motif) else null end,
         suspendu_le = case when p_suspendre then now() else null end
  where id = p_id;
  if not found then raise exception 'Atelier introuvable.'; end if;
  perform public.journaliser_admin(case when p_suspendre then 'atelier_suspendu' else 'atelier_reactive' end, 'atelier', p_id, jsonb_build_object('motif', p_motif));
end $$;

create or replace function public.admin_accorder_formule(p_atelier uuid, p_formule text, p_jours integer, p_essai boolean default false, p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  if not exists (select 1 from public.formules where code = p_formule) then raise exception 'Formule inconnue.'; end if;
  if p_formule = 'decouverte' then
    update public.abonnements set formule = 'decouverte', periodicite = null, statut = 'actif', debut = current_date, fin = null, essai_fin = null where atelier_id = p_atelier;
  else
    if p_jours is null or p_jours < 1 or p_jours > 3650 then raise exception 'Indiquez une durée comprise entre 1 et 3650 jours.'; end if;
    update public.abonnements set formule = p_formule, statut = case when p_essai then 'essai' else 'actif' end, debut = current_date,
           fin = current_date + p_jours, essai_fin = case when p_essai then current_date + p_jours else null end where atelier_id = p_atelier;
  end if;
  if not found then raise exception 'Abonnement introuvable.'; end if;
  perform public.journaliser_admin('formule_accordee', 'atelier', p_atelier, jsonb_build_object('formule', p_formule, 'jours', p_jours, 'essai', p_essai, 'motif', p_motif));
end $$;

create or replace function public.admin_prolonger(p_atelier uuid, p_jours integer, p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
declare a public.abonnements;
begin
  perform public.admin_garde(true);
  if p_jours is null or p_jours < 1 or p_jours > 3650 then raise exception 'Indiquez une durée comprise entre 1 et 3650 jours.'; end if;
  select * into a from public.abonnements where atelier_id = p_atelier;
  if not found then raise exception 'Abonnement introuvable.'; end if;
  if a.fin is null then raise exception 'Cette formule n''a pas d''échéance : rien à prolonger.'; end if;
  update public.abonnements set fin = greatest(fin, current_date) + p_jours,
         statut = case when statut = 'expire' then (case when essai_fin is not null then 'essai' else 'actif' end) else statut end,
         essai_fin = case when essai_fin is not null then greatest(fin, current_date) + p_jours else null end
  where atelier_id = p_atelier;
  perform public.journaliser_admin('abonnement_prolonge', 'atelier', p_atelier, jsonb_build_object('jours', p_jours, 'motif', p_motif));
end $$;

-- ---------- Demandes d'abonnement ----------
create or replace function public.admin_demandes_abonnement(p_statut text default 'en_attente')
returns table (id uuid, atelier_id uuid, atelier_nom text, formule text, periodicite text, montant bigint, statut text, cree_le timestamptz,
               confirme_le timestamptz, periode_debut date, periode_fin date, mode text, reference text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query
  select d.id, d.atelier_id, a.nom, d.formule, d.periodicite, d.montant, d.statut, d.cree_le, d.confirme_le, d.periode_debut, d.periode_fin, d.mode, d.reference
  from public.abonnement_paiements d join public.ateliers a on a.id = d.atelier_id
  where (coalesce(p_statut, '') = '' or d.statut = p_statut)
  order by d.cree_le desc limit 100;
end $$;

create or replace function public.admin_confirmer_paiement(p_id uuid, p_mode text default null, p_reference text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_atelier uuid; v_formule text;
begin
  perform public.admin_garde(true);
  select atelier_id, formule into v_atelier, v_formule from public.abonnement_paiements where id = p_id;
  if v_atelier is null then raise exception 'Demande introuvable.'; end if;
  perform public.activer_abonnement(p_id, p_mode, p_reference);
  perform public.journaliser_admin('paiement_abonnement_confirme', 'atelier', v_atelier, jsonb_build_object('formule', v_formule, 'mode', p_mode, 'reference', p_reference));
end $$;

create or replace function public.admin_refuser_paiement(p_id uuid, p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_atelier uuid;
begin
  perform public.admin_garde(true);
  update public.abonnement_paiements set statut = 'echoue' where id = p_id and statut = 'en_attente' returning atelier_id into v_atelier;
  if v_atelier is null then raise exception 'Demande introuvable ou déjà traitée.'; end if;
  perform public.journaliser_admin('paiement_abonnement_refuse', 'atelier', v_atelier, jsonb_build_object('motif', p_motif));
end $$;

-- ---------- Formules ----------
create or replace function public.admin_formule_modifier(p_code text, p_prix_mensuel bigint, p_prix_trimestriel bigint, p_prix_annuel bigint,
  p_max_clients integer, p_max_commandes_mois integer, p_max_photos integer, p_max_utilisateurs integer, p_fonctionnalites jsonb, p_actif boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  update public.formules set prix_mensuel = p_prix_mensuel, prix_trimestriel = p_prix_trimestriel, prix_annuel = p_prix_annuel,
         max_clients = p_max_clients, max_commandes_mois = p_max_commandes_mois, max_photos = p_max_photos, max_utilisateurs = p_max_utilisateurs,
         fonctionnalites = coalesce(p_fonctionnalites, fonctionnalites), actif = p_actif
  where code = p_code;
  if not found then raise exception 'Formule introuvable.'; end if;
  perform public.journaliser_admin('formule_modifiee', 'formule', null, jsonb_build_object('code', p_code, 'prix_mensuel', p_prix_mensuel, 'prix_trimestriel', p_prix_trimestriel,
    'prix_annuel', p_prix_annuel, 'max_clients', p_max_clients, 'max_commandes_mois', p_max_commandes_mois, 'max_photos', p_max_photos, 'max_utilisateurs', p_max_utilisateurs,
    'fonctionnalites', p_fonctionnalites, 'actif', p_actif));
end $$;

-- ---------- Annonces ----------
create or replace function public.admin_annonces()
returns setof public.annonces language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query select * from public.annonces order by cree_le desc limit 100;
end $$;

create or replace function public.admin_annonce_creer(p_titre text, p_message text, p_type text default 'info', p_fin timestamptz default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.admin_garde(true);
  if char_length(trim(coalesce(p_titre, ''))) < 3 or char_length(trim(coalesce(p_message, ''))) < 5 then raise exception 'Renseignez un titre et un message.'; end if;
  insert into public.annonces (titre, message, type, fin, cree_par) values (trim(p_titre), trim(p_message), coalesce(p_type, 'info'), p_fin, auth.uid()) returning id into v_id;
  perform public.journaliser_admin('annonce_creee', 'annonce', v_id, jsonb_build_object('titre', p_titre, 'type', p_type));
end $$;

create or replace function public.admin_annonce_basculer(p_id uuid, p_actif boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  update public.annonces set actif = p_actif where id = p_id;
  perform public.journaliser_admin(case when p_actif then 'annonce_activee' else 'annonce_desactivee' end, 'annonce', p_id, '{}'::jsonb);
end $$;

create or replace function public.admin_annonce_supprimer(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  delete from public.annonces where id = p_id;
  perform public.journaliser_admin('annonce_supprimee', 'annonce', p_id, '{}'::jsonb);
end $$;

-- ---------- Assistance ----------
create or replace function public.admin_assistance(p_statut text default null)
returns table (id uuid, atelier_id uuid, atelier_nom text, auteur_nom text, auteur_email text, sujet text, message text, statut text, reponse text, cree_le timestamptz, repondu_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query
  select s.id, s.atelier_id, a.nom, p.nom_complet, u.email::text, s.sujet, s.message, s.statut, s.reponse, s.cree_le, s.repondu_le
  from public.assistance s join public.ateliers a on a.id = s.atelier_id join public.profils p on p.id = s.user_id join auth.users u on u.id = s.user_id
  where (coalesce(p_statut, '') = '' or s.statut = p_statut)
  order by (s.statut = 'resolue'), s.cree_le desc limit 100;
end $$;

create or replace function public.admin_assistance_repondre(p_id uuid, p_reponse text, p_statut text default 'resolue')
returns void language plpgsql security definer set search_path = public as $$
declare s public.assistance;
begin
  perform public.admin_garde();
  if p_statut not in ('ouverte', 'en_cours', 'resolue') then raise exception 'Statut invalide.'; end if;
  update public.assistance set reponse = nullif(trim(coalesce(p_reponse, '')), ''), statut = p_statut, repondu_par = auth.uid(), repondu_le = now(), modifie_le = now()
  where id = p_id returning * into s;
  if not found then raise exception 'Demande introuvable.'; end if;
  if s.reponse is not null then
    insert into public.notifications (atelier_id, user_id, type, titre, message, lien, cle_unique)
    values (s.atelier_id, s.user_id, 'assistance', 'Réponse de l''assistance', left(s.reponse, 140), '/aide', 'aide:' || s.id || ':' || extract(epoch from now())::bigint)
    on conflict do nothing;
  end if;
  perform public.journaliser_admin('assistance_traitee', 'assistance', p_id, jsonb_build_object('statut', p_statut));
end $$;

-- ---------- Réglages, journal, équipe ----------
create or replace function public.admin_parametre_definir(p_cle text, p_valeur text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  if p_cle not in ('contact_nom', 'contact_telephone', 'contact_whatsapp', 'contact_email') then raise exception 'Réglage inconnu.'; end if;
  insert into public.parametres_plateforme (cle, valeur) values (p_cle, left(trim(coalesce(p_valeur, '')), 120))
  on conflict (cle) do update set valeur = excluded.valeur, modifie_le = now();
  perform public.journaliser_admin('parametre_modifie', 'parametre', null, jsonb_build_object('cle', p_cle));
end $$;

create or replace function public.admin_journal(p_limite integer default 50, p_decalage integer default 0)
returns table (id uuid, acteur_email text, action text, cible_type text, cible_id uuid, detail jsonb, cree_le timestamptz, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  return query select j.id, j.acteur_email, j.action, j.cible_type, j.cible_id, j.detail, j.cree_le, count(*) over ()
  from public.journal_audit j order by j.cree_le desc limit least(coalesce(p_limite, 50), 200) offset greatest(coalesce(p_decalage, 0), 0);
end $$;

create or replace function public.admin_equipe()
returns table (user_id uuid, email text, nom text, role text, cree_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query select a.user_id, u.email::text, p.nom_complet, a.role, a.cree_le
  from public.admins_plateforme a join auth.users u on u.id = a.user_id left join public.profils p on p.id = a.user_id order by a.cree_le;
end $$;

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

create or replace function public.admin_equipe_retirer(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde(true);
  if (select role from public.admins_plateforme where user_id = p_user) = 'administrateur'
     and (select count(*) from public.admins_plateforme where role = 'administrateur') <= 1 then
    raise exception 'Impossible : il doit rester au moins un administrateur.';
  end if;
  delete from public.admins_plateforme where user_id = p_user;
  perform public.journaliser_admin('admin_retire', 'admin', p_user, '{}'::jsonb);
end $$;

-- ---------- Droits d'exécution : réservés aux utilisateurs connectés (le contrôle d'accès est dans chaque fonction) ----------
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname = 'journaliser_admin') loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    if r.proname not in ('admin_garde', 'journaliser_admin') then
      execute format('grant execute on function %s to authenticated', r.sig);
    end if;
  end loop;
end $$;
