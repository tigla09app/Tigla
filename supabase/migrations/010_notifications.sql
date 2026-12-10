-- =====================================================================
-- TIGLA · Migration 010 · Notifications, abonnements push et préférences (V7)
-- À exécuter APRÈS la migration 009. Réexécutable sans danger.
-- =====================================================================

-- Alertes visibles dans l'application (une ligne par destinataire)
create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  atelier_id   uuid not null references public.ateliers(id) on delete cascade,
  user_id      uuid not null references public.profils(id) on delete cascade,
  type         text not null,
  titre        text not null,
  message      text not null,
  lien         text,
  commande_id  uuid references public.commandes(id) on delete cascade,
  cle_unique   text not null,                -- évite d'envoyer deux fois le même rappel
  lue_le       timestamptz,
  cree_le      timestamptz not null default now(),
  unique (user_id, cle_unique)
);
create index if not exists idx_notifications_user on public.notifications(user_id, cree_le desc);
create index if not exists idx_notifications_nonlues on public.notifications(user_id) where lue_le is null;

-- Appareils qui ont accepté les notifications push
create table if not exists public.abonnements_push (
  id          uuid primary key default gen_random_uuid(),
  atelier_id  uuid not null references public.ateliers(id) on delete cascade,
  user_id     uuid not null references public.profils(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  cree_le     timestamptz not null default now()
);
create index if not exists idx_abonnements_user on public.abonnements_push(user_id);

-- Rappels choisis par chaque utilisateur (tout est activé par défaut)
create table if not exists public.preferences_notifications (
  user_id     uuid primary key references public.profils(id) on delete cascade,
  j7          boolean not null default true,
  j3          boolean not null default true,
  j1          boolean not null default true,
  j0          boolean not null default true,
  retard      boolean not null default true,
  essayage    boolean not null default true,
  solde       boolean not null default true,
  modifie_le  timestamptz not null default now()
);

-- Enregistre (ou transfère) un appareil pour l'utilisateur connecté
create or replace function public.enregistrer_abonnement_push(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_atelier uuid;
begin
  if auth.uid() is null then raise exception 'Vous devez être connecté.'; end if;
  select atelier_id into v_atelier from public.membres_atelier where user_id = auth.uid() and actif limit 1;
  if v_atelier is null then raise exception 'Aucun atelier rattaché à ce compte.'; end if;
  insert into public.abonnements_push (atelier_id, user_id, endpoint, p256dh, auth, user_agent)
  values (v_atelier, auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update
    set user_id = auth.uid(), atelier_id = v_atelier, p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent;
end $$;
revoke all on function public.enregistrer_abonnement_push(text, text, text, text) from public, anon;
grant execute on function public.enregistrer_abonnement_push(text, text, text, text) to authenticated;

-- Sécurité : chacun ne voit et ne gère que ses propres alertes et appareils
alter table public.notifications              enable row level security;
alter table public.abonnements_push           enable row level security;
alter table public.preferences_notifications  enable row level security;

drop policy if exists notifications_lecture on public.notifications;
create policy notifications_lecture on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_lue on public.notifications;
create policy notifications_lue on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists notifications_suppression on public.notifications;
create policy notifications_suppression on public.notifications for delete to authenticated using (user_id = auth.uid());

drop policy if exists abonnements_lecture on public.abonnements_push;
create policy abonnements_lecture on public.abonnements_push for select to authenticated using (user_id = auth.uid());
drop policy if exists abonnements_suppression on public.abonnements_push;
create policy abonnements_suppression on public.abonnements_push for delete to authenticated using (user_id = auth.uid());

drop policy if exists preferences_lecture on public.preferences_notifications;
create policy preferences_lecture on public.preferences_notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists preferences_insertion on public.preferences_notifications;
create policy preferences_insertion on public.preferences_notifications for insert to authenticated with check (user_id = auth.uid());
drop policy if exists preferences_modification on public.preferences_notifications;
create policy preferences_modification on public.preferences_notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Droits : les alertes ne sont créées que par les Edge Functions (service_role)
grant select, delete on public.notifications to authenticated;
grant update (lue_le) on public.notifications to authenticated;
grant select, delete on public.abonnements_push to authenticated;
grant select, insert, update on public.preferences_notifications to authenticated;
grant all on public.notifications, public.abonnements_push, public.preferences_notifications to service_role;
revoke all on public.notifications, public.abonnements_push, public.preferences_notifications from anon;
