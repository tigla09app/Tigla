import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { calculerDroits, type Droits, type Formule } from '@/lib/abonnement';
import { calculerPermissions, type Permissions } from '@/lib/permissions';

export type Contexte = {
  supabase: ReturnType<typeof createClient>;
  user: { id: string; email?: string };
  profil: { nom_complet: string | null; telephone: string | null; photo_path?: string | null } | null;
  erreur: string | null;
  nonLues: number;
  droits: Droits;
  permissions: Permissions;
  estAdmin: boolean;
  annonces: { id: string; titre: string; message: string; type: string }[];
  membre: {
    role: 'proprietaire' | 'gestionnaire' | 'collaborateur';
    atelier: { id: string; nom: string; type: string; plan: string; ville: string | null; telephone: string | null; statut: string; logo_path?: string | null; capacite_jour?: number; abonnement?: any };
  } | null;
};

const ATELIER = 'id, nom, type, plan, ville, telephone, statut';

/** Récupère l’utilisateur connecté, son profil et son atelier (une seule fois par requête, requêtes en parallèle). */
export const getContexte = cache(async (): Promise<Contexte> => {
  const supabase = createClient();
  // Lecture locale de la session (aucun aller-retour vers le serveur d'authentification).
  // Les données restent protégées : chaque requête est vérifiée par Supabase (RLS) à partir du jeton de connexion.
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) redirect('/connexion');

  const lireMembre = (cols: string, avecDroits = true) => supabase.from('membres_atelier')
    .select(`role${avecDroits ? ', permissions' : ''}, atelier:ateliers(${cols})`).eq('user_id', user.id).eq('actif', true).limit(1).maybeSingle();
  const lireProfil = (cols: string) => supabase.from('profils').select(cols).eq('id', user.id).maybeSingle();

  const NIVEAUX = [
    ATELIER + ', logo_path, capacite_jour, abonnement:abonnements(formule, periodicite, statut, debut, fin, essai_fin)',
    ATELIER + ', logo_path, capacite_jour',
    ATELIER,
  ];
  let [m, p, n, fo, ad, an] = await Promise.all([
    lireMembre(NIVEAUX[0]), lireProfil('nom_complet, telephone, photo_path'),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('lue_le', null),
    supabase.from('formules').select('*').order('ordre'),
    supabase.from('admins_plateforme').select('role').eq('user_id', user.id).maybeSingle(),
    supabase.from('annonces').select('id, titre, message, type').order('cree_le', { ascending: false }).limit(3),
  ]);
  // Migrations pas encore exécutées : on relit avec moins de colonnes
  if (m.error && /does not exist|relationship|could not find/i.test(m.error.message)) m = await lireMembre(NIVEAUX[0], false);
  for (let i = 1; m.error && /does not exist|relationship|could not find/i.test(m.error.message) && i < NIVEAUX.length; i++) m = await lireMembre(NIVEAUX[i], false);
  if (p.error && /does not exist/i.test(p.error.message)) p = await lireProfil('nom_complet, telephone');

  const membre = (m.data as any) ?? null;
  const erreur = m.error ? m.error.message : membre && !membre.atelier ? 'Votre atelier existe mais ses informations ne sont pas lisibles (droits d’accès).' : null;
  return { supabase, user: { id: user.id, email: user.email }, profil: (p.data as any) ?? null, membre: erreur ? null : membre, erreur, nonLues: n.count ?? 0, permissions: calculerPermissions(membre?.role, membre?.permissions), estAdmin: !!(ad as any)?.data, annonces: (((an as any)?.data) ?? []) as any[],
    droits: calculerDroits(Array.isArray(membre?.atelier?.abonnement) ? membre.atelier.abonnement[0] : membre?.atelier?.abonnement, ((fo as any).data ?? []) as Formule[], new Date().toISOString().slice(0, 10)) };
});

export const ROLES: Record<string, string> = { proprietaire: 'Responsable', gestionnaire: 'Gestionnaire', collaborateur: 'Collaborateur' };
export const TYPES_ATELIER: Record<string, string> = { independant: 'Couturier indépendant', atelier: 'Atelier avec équipe' };
export const PLANS: Record<string, string> = { decouverte: 'Découverte', professionnelle: 'Professionnelle', atelier: 'Atelier' };
