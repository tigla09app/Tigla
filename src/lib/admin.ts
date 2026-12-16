import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/** Accès réservé aux administrateurs de la plateforme (rôles : administrateur ou support). */
export const getAdmin = cache(async () => {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect('/connexion');
  const user = session.user;
  const { data } = await supabase.from('admins_plateforme').select('role').eq('user_id', user.id).maybeSingle();
  if (!data) redirect('/tableau-de-bord');
  return { supabase, user: { id: user.id, email: user.email ?? '' }, role: data.role as 'administrateur' | 'support', estSuper: data.role === 'administrateur' };
});

export const ACTIONS_AUDIT: Record<string, string> = {
  atelier_suspendu: 'Atelier suspendu', atelier_reactive: 'Atelier réactivé', formule_accordee: 'Formule accordée', abonnement_prolonge: 'Abonnement prolongé',
  paiement_abonnement_confirme: 'Paiement d’abonnement confirmé', paiement_abonnement_refuse: 'Demande d’abonnement refusée', formule_modifiee: 'Formule modifiée',
  annonce_creee: 'Annonce publiée', annonce_activee: 'Annonce activée', annonce_desactivee: 'Annonce désactivée', annonce_supprimee: 'Annonce supprimée',
  assistance_traitee: 'Demande d’assistance traitée', parametre_modifie: 'Réglage modifié', admin_ajoute: 'Administrateur ajouté', admin_retire: 'Administrateur retiré',
};
