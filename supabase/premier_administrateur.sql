-- =====================================================================
-- TIGLA · Création du premier administrateur de la plateforme
-- À exécuter UNE FOIS dans le SQL Editor, APRÈS :
--   1. la migration 013
--   2. l'inscription du propriétaire sur l'application avec l'email ci-dessous
--      (et la confirmation de son adresse email si elle est demandée).
-- =====================================================================
insert into public.admins_plateforme (user_id, role)
select id, 'administrateur' from auth.users where lower(email) = lower('tigla09.app@gmail.com')
on conflict (user_id) do update set role = 'administrateur';

-- Vérification : doit afficher une ligne avec le rôle « administrateur »
select u.email, a.role, a.cree_le from public.admins_plateforme a join auth.users u on u.id = a.user_id;
