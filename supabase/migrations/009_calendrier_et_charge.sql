-- =====================================================================
-- TIGLA · Migration 009 · Calendrier et charge de travail (V6)
-- À exécuter APRÈS la migration 008. Réexécutable sans danger.
-- =====================================================================

-- Complexité et temps estimé de chaque vêtement (servent à mesurer la charge d'une journée)
alter table public.vetements add column if not exists complexite text not null default 'moyenne'
  check (complexite in ('simple', 'moyenne', 'complexe'));
alter table public.vetements add column if not exists temps_estime_heures numeric(5,1)
  check (temps_estime_heures is null or (temps_estime_heures > 0 and temps_estime_heures <= 200));

-- Capacité de l'atelier par jour de livraison, en « points » (1 point ≈ 2 heures de travail)
alter table public.ateliers add column if not exists capacite_jour integer not null default 8
  check (capacite_jour between 1 and 100);

create index if not exists idx_commandes_essayage on public.commandes(atelier_id, date_essayage) where date_essayage is not null;
create index if not exists idx_commandes_livraison on public.commandes(atelier_id, date_livraison_prevue);
