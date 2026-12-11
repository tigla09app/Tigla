-- =====================================================================
-- TIGLA · Migration 011 · Recherche, filtres et archivage des commandes (V8)
-- À exécuter APRÈS la migration 010. Réexécutable sans danger.
-- Ajoute à la vue « v_commandes_finance » : l'archivage, la date de dernière modification et le téléphone du client.
-- =====================================================================

create or replace view public.v_commandes_finance with (security_invoker = true) as
select c.id as commande_id, c.atelier_id, c.reference, c.statut, c.priorite, c.date_livraison_prevue,
       c.prix_total, c.client_id, cl.prenom, cl.nom,
       coalesce(sum(p.montant) filter (where p.annule_le is null), 0)::bigint as total_paye,
       (c.prix_total - coalesce(sum(p.montant) filter (where p.annule_le is null), 0))::bigint as solde,
       (count(p.id) filter (where p.annule_le is null))::int as nb_paiements,
       c.archive_le, c.modifie_le, cl.telephone
from public.commandes c
join public.clients cl on cl.id = c.client_id
left join public.paiements p on p.commande_id = c.id
group by c.id, cl.id;

grant select on public.v_commandes_finance to authenticated;
grant all on public.v_commandes_finance to service_role;
revoke all on public.v_commandes_finance from anon;

create index if not exists idx_commandes_archive on public.commandes(atelier_id, archive_le);
