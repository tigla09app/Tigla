/** Statuts de commande (cahier des charges 4.4). */
export const STATUTS_COMMANDE = [
  { cle: 'nouvelle', label: 'Nouvelle commande', court: 'Nouvelle', classes: 'bg-indigo-soft text-indigo' },
  { cle: 'attente_confection', label: 'En attente de confection', court: 'À confectionner', classes: 'bg-surface2 text-muted' },
  { cle: 'en_cours', label: 'En cours de confection', court: 'En confection', classes: 'bg-gold-bright/20 text-gold' },
  { cle: 'attente_essayage', label: 'En attente d’essayage', court: 'Essayage', classes: 'bg-purple-500/15 text-purple-700 dark:text-purple-300' },
  { cle: 'retouche', label: 'En retouche', court: 'Retouche', classes: 'bg-warn/15 text-warn' },
  { cle: 'prete', label: 'Prête pour livraison', court: 'Prête', classes: 'bg-success/15 text-success' },
  { cle: 'livree', label: 'Livrée', court: 'Livrée', classes: 'bg-success text-white' },
  { cle: 'annulee', label: 'Annulée', court: 'Annulée', classes: 'bg-danger/15 text-danger' },
] as const;

export const STATUT: Record<string, (typeof STATUTS_COMMANDE)[number]> = Object.fromEntries(STATUTS_COMMANDE.map((s) => [s.cle, s]));
/** Étapes du parcours principal (la retouche est une étape facultative) */
export const PARCOURS = ['nouvelle', 'attente_confection', 'en_cours', 'attente_essayage', 'prete', 'livree'] as const;
export const SUIVANT: Record<string, string> = {
  nouvelle: 'attente_confection', attente_confection: 'en_cours', en_cours: 'attente_essayage',
  attente_essayage: 'prete', retouche: 'prete', prete: 'livree',
};
export const EN_PRODUCTION = ['nouvelle', 'attente_confection', 'en_cours', 'attente_essayage', 'retouche'];
export const CLOTUREES = ['livree', 'annulee'];
