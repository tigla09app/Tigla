/** Statuts de commande (cahier des charges 4.4). Utilisés dès la V4. */
export const STATUTS_COMMANDE = [
  { cle: 'nouvelle', label: 'Nouvelle commande', classes: 'bg-indigo-soft text-indigo' },
  { cle: 'attente_confection', label: 'En attente de confection', classes: 'bg-surface2 text-muted' },
  { cle: 'en_cours', label: 'En cours de confection', classes: 'bg-gold-bright/20 text-gold' },
  { cle: 'attente_essayage', label: 'En attente d’essayage', classes: 'bg-purple-500/15 text-purple-700 dark:text-purple-300' },
  { cle: 'retouche', label: 'En retouche', classes: 'bg-warn/15 text-warn' },
  { cle: 'prete', label: 'Prête pour livraison', classes: 'bg-success/15 text-success' },
  { cle: 'livree', label: 'Livrée', classes: 'bg-success text-white' },
  { cle: 'annulee', label: 'Annulée', classes: 'bg-danger/15 text-danger' },
] as const;
