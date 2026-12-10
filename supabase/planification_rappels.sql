-- =====================================================================
-- TIGLA · Planification des rappels automatiques (V7)
-- À exécuter UNE FOIS dans le SQL Editor, APRÈS avoir déployé la fonction « rappels-quotidiens ».
-- ⚠️ Remplacez les deux valeurs en MAJUSCULES avant de cliquer sur Run :
--    1. VOTRE-REF-PROJET : la partie avant « .supabase.co » de l'URL de votre projet Supabase
--    2. VOTRE_CODE_SECRET : le même code que le secret CRON_SECRET des Edge Functions
-- =====================================================================

create extension if not exists pg_cron  with schema pg_catalog;
create extension if not exists pg_net   with schema extensions;

-- Supprime une ancienne planification du même nom (permet de relancer ce script)
do $$ begin perform cron.unschedule('tigla-rappels-quotidiens'); exception when others then null; end $$;

-- Tous les jours à 07:00 (heure UTC = heure du Burkina Faso)
select cron.schedule(
  'tigla-rappels-quotidiens',
  '0 7 * * *',
  $job$
    select net.http_post(
      url     := 'https://VOTRE-REF-PROJET.supabase.co/functions/v1/rappels-quotidiens',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'VOTRE_CODE_SECRET'),
      body    := '{}'::jsonb
    );
  $job$
);

-- Pour TESTER tout de suite sans attendre 07:00, exécutez séparément la requête suivante
-- (mêmes remplacements) puis ouvrez la page Notifications de l'application :
--
-- select net.http_post(
--   url     := 'https://VOTRE-REF-PROJET.supabase.co/functions/v1/rappels-quotidiens',
--   headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'VOTRE_CODE_SECRET'),
--   body    := '{}'::jsonb
-- );
