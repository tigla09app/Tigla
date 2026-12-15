-- =====================================================================
-- TIGLA · Planification : marquer chaque nuit les abonnements expirés (V9)
-- À exécuter UNE FOIS dans le SQL Editor, après la migration 012.
-- (Facultatif : l'application calcule déjà la formule applicable d'après la date de fin.)
-- =====================================================================
create extension if not exists pg_cron with schema pg_catalog;
do $$ begin perform cron.unschedule('tigla-expiration-abonnements'); exception when others then null; end $$;
select cron.schedule('tigla-expiration-abonnements', '5 0 * * *', $$ select public.expirer_abonnements(); $$);
