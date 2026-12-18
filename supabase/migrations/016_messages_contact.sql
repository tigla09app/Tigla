-- =====================================================================
-- Tiigla · Migration 016 · Messages du formulaire de contact
-- À exécuter APRÈS la migration 015. Réexécutable sans danger.
-- Chaque message est archivé (en plus de l'email envoyé à contact@tiigla.com) :
-- aucun message n'est perdu si l'envoi d'email échoue. Visible dans Administration > Messages.
-- =====================================================================

create table if not exists public.messages_contact (
  id         uuid primary key default gen_random_uuid(),
  nom        text not null check (char_length(trim(nom)) between 2 and 80),
  email      text not null check (char_length(email) between 5 and 160),
  sujet      text not null check (char_length(sujet) between 2 and 40),
  message    text not null check (char_length(trim(message)) between 10 and 3000),
  user_id    uuid references auth.users(id) on delete set null,
  traite     boolean not null default false,
  traite_par uuid references auth.users(id) on delete set null,
  traite_le  timestamptz,
  cree_le    timestamptz not null default now()
);
create index if not exists idx_messages_contact on public.messages_contact(traite, cree_le desc);
alter table public.messages_contact enable row level security;   -- aucune politique : accessible uniquement par les fonctions ci-dessous
revoke all on public.messages_contact from anon, authenticated;
grant all on public.messages_contact to service_role;

-- Envoi depuis la page publique (visiteur non connecté inclus), avec limitation anti-abus
create or replace function public.soumettre_contact(p_nom text, p_email text, p_sujet text, p_message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_email text := lower(trim(coalesce(p_email, '')));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse email invalide.'; end if;
  if (select count(*) from public.messages_contact where lower(email) = v_email and cree_le > now() - interval '1 hour') >= 3 then
    raise exception 'Vous avez déjà envoyé plusieurs messages récemment. Réessayez dans une heure.';
  end if;
  if (select count(*) from public.messages_contact where cree_le > now() - interval '1 hour') >= 60 then
    raise exception 'Le service est momentanément très sollicité. Réessayez dans quelques minutes.';
  end if;
  insert into public.messages_contact (nom, email, sujet, message, user_id)
  values (trim(p_nom), v_email, left(trim(p_sujet), 40), trim(p_message), auth.uid()) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.soumettre_contact(text, text, text, text) from public;
grant execute on function public.soumettre_contact(text, text, text, text) to anon, authenticated;

-- Lecture et traitement par l'administration
create or replace function public.admin_messages_contact(p_limite integer default 50, p_decalage integer default 0)
returns table (id uuid, nom text, email text, sujet text, message text, traite boolean, cree_le timestamptz, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_garde();
  return query select m.id, m.nom, m.email, m.sujet, m.message, m.traite, m.cree_le, count(*) over ()
  from public.messages_contact m order by m.traite, m.cree_le desc
  limit least(coalesce(p_limite, 50), 100) offset greatest(coalesce(p_decalage, 0), 0);
end $$;

create or replace function public.admin_message_traiter(p_id uuid, p_traite boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_garde();
  update public.messages_contact set traite = p_traite, traite_par = case when p_traite then auth.uid() end, traite_le = case when p_traite then now() end where id = p_id;
end $$;

revoke all on function public.admin_messages_contact(integer, integer), public.admin_message_traiter(uuid, boolean) from public, anon;
grant execute on function public.admin_messages_contact(integer, integer), public.admin_message_traiter(uuid, boolean) to authenticated;
