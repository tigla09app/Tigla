import type { SupabaseClient } from '@supabase/supabase-js';

/** Commandes non clôturées dont la livraison OU l'essayage tombe dans la période. */
export async function commandesPeriode(supabase: SupabaseClient, atelierId: string, debut: string, fin: string) {
  const { data } = await supabase.from('commandes')
    .select('id, reference, statut, priorite, date_livraison_prevue, date_essayage, client:clients(prenom, nom), vetements(type, libelle, complexite, temps_estime_heures, statut)')
    .eq('atelier_id', atelierId)
    .not('statut', 'in', '(livree,annulee)')
    .or(`and(date_livraison_prevue.gte.${debut},date_livraison_prevue.lte.${fin}),and(date_essayage.gte.${debut},date_essayage.lte.${fin})`)
    .limit(1000);
  return (data ?? []) as any[];
}
