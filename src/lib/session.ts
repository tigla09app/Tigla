import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type Contexte = {
  supabase: ReturnType<typeof createClient>;
  user: { id: string; email?: string };
  profil: { nom_complet: string | null; telephone: string | null } | null;
  erreur: string | null;
  membre: {
    role: 'proprietaire' | 'gestionnaire' | 'collaborateur';
    atelier: { id: string; nom: string; type: string; plan: string; ville: string | null; telephone: string | null; statut: string };
  } | null;
};

/** Récupère l’utilisateur connecté, son profil et son atelier (une seule fois par requête). */
export const getContexte = cache(async (): Promise<Contexte> => {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion');

  const { data: membre, error: erreurMembre } = await supabase
    .from('membres_atelier')
    .select('role, atelier:ateliers(id, nom, type, plan, ville, telephone, statut)')
    .eq('user_id', user.id)
    .eq('actif', true)
    .limit(1)
    .maybeSingle();

  const { data: profil } = await supabase
    .from('profils')
    .select('nom_complet, telephone')
    .eq('id', user.id)
    .maybeSingle();

  const m = (membre as any) ?? null;
  // Un atelier dont les détails ne sont pas lisibles est une anomalie de droits, pas un compte « sans atelier ».
  const erreur = erreurMembre ? erreurMembre.message : m && !m.atelier ? 'Votre atelier existe mais ses informations ne sont pas lisibles (droits d’accès).' : null;
  return { supabase, user: { id: user.id, email: user.email }, profil, membre: erreur ? null : m, erreur };
});

export const ROLES: Record<string, string> = {
  proprietaire: 'Responsable',
  gestionnaire: 'Gestionnaire',
  collaborateur: 'Collaborateur',
};
export const TYPES_ATELIER: Record<string, string> = {
  independant: 'Couturier indépendant',
  atelier: 'Atelier avec équipe',
};
export const PLANS: Record<string, string> = {
  decouverte: 'Découverte',
  professionnelle: 'Professionnelle',
  atelier: 'Atelier',
};
