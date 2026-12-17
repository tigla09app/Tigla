export type Permissions = { clients_ecriture: boolean; commandes_ecriture: boolean; avancement: boolean; paiements: boolean; equipe: boolean };

export const LIBELLES_PERMISSIONS: [keyof Omit<Permissions, 'equipe'>, string, string][] = [
  ['clients_ecriture', 'Clients et mesures', 'Créer et modifier les fiches clients et les mesures.'],
  ['commandes_ecriture', 'Commandes', 'Créer et modifier les commandes, ajouter des photos de tissus et modèles.'],
  ['avancement', 'Avancement de la confection', 'Changer le statut des commandes et des vêtements.'],
  ['paiements', 'Paiements', 'Voir et enregistrer les paiements, les soldes et les reçus.'],
];
export const DEFAUT_COLLABORATEUR = { clients_ecriture: true, commandes_ecriture: true, avancement: true, paiements: false };
export const ROLES_EQUIPE: Record<string, string> = { proprietaire: 'Responsable', gestionnaire: 'Gestionnaire', collaborateur: 'Collaborateur' };

/** Droits effectifs : le responsable et les gestionnaires ont tous les droits de travail. */
export function calculerPermissions(role: string | undefined, brutes: Record<string, boolean> | null | undefined): Permissions {
  if (role === 'proprietaire' || role === 'gestionnaire') return { clients_ecriture: true, commandes_ecriture: true, avancement: true, paiements: true, equipe: role === 'proprietaire' };
  const p = brutes ?? {};
  return { clients_ecriture: !!p.clients_ecriture, commandes_ecriture: !!p.commandes_ecriture, avancement: !!p.avancement, paiements: !!p.paiements, equipe: false };
}

/** Traduit les refus de droits de la base en message clair. */
export function lisible(message?: string | null): string {
  const m = message ?? '';
  if (/row-level security|permission denied/i.test(m)) return 'Votre rôle ne permet pas cette action. Demandez au responsable de l’atelier de modifier vos droits.';
  return m || 'Erreur inconnue';
}
