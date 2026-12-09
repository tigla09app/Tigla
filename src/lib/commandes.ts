export const TYPES_VETEMENT: Record<string, string> = {
  robe: 'Robe', chemise: 'Chemise', pantalon: 'Pantalon', boubou: 'Boubou', jupe: 'Jupe',
  haut: 'Haut ou blouse', ensemble: 'Ensemble', costume: 'Costume', autre: 'Autre',
};
export const PRIORITES: Record<string, string> = { normale: 'Normale', haute: 'Haute', urgente: 'Urgente' };
export const ORIGINES: Record<string, string> = { client: 'Apporté par le client', atelier: 'Fourni par l’atelier' };

export const MODES_PAIEMENT: Record<string, string> = { especes: 'Espèces', mobile_money: 'Mobile Money', virement: 'Virement', autre: 'Autre' };
export const NATURES_PAIEMENT: Record<string, string> = { avance: 'Avance', versement: 'Versement', solde: 'Solde' };

export const aujourdhui = () => new Date().toISOString().slice(0, 10);
export const fmtFcfa = (n: number | null | undefined) => `${(n ?? 0).toLocaleString('fr-FR')} FCFA`;
export const dateLongue = (d?: string | null) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
export const dateCourte = (d?: string | null) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—');
export const joursEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Indicateur de délai pour une commande non clôturée. */
export function etatDelai(date: string | null | undefined, statut: string): { label: string; classes: string } | null {
  if (!date || statut === 'livree' || statut === 'annulee') return null;
  const j = joursEntre(aujourdhui(), date);
  if (j < 0) return { label: `En retard de ${-j} j`, classes: 'bg-danger/15 text-danger' };
  if (j === 0) return { label: 'À livrer aujourd’hui', classes: 'bg-warn/15 text-warn' };
  if (j === 1) return { label: 'Demain', classes: 'bg-warn/15 text-warn' };
  if (j <= 3) return { label: `Dans ${j} jours`, classes: 'bg-gold-bright/20 text-gold' };
  return { label: `Dans ${j} jours`, classes: 'bg-surface2 text-muted' };
}

export const LIBELLES_JOURNAL = (type: string, ancien: string | null, nouveau: string | null, statut: Record<string, { label: string }>) => {
  switch (type) {
    case 'creation': return `Commande créée (${nouveau})`;
    case 'statut': return `Statut : ${statut[ancien ?? '']?.label ?? ancien} → ${statut[nouveau ?? '']?.label ?? nouveau}`;
    case 'livraison': return `Livraison prévue : ${dateLongue(ancien)} → ${dateLongue(nouveau)}`;
    case 'prix': return `Prix : ${fmtFcfa(Number(ancien))} → ${fmtFcfa(Number(nouveau))}`;
    case 'priorite': return `Priorité : ${PRIORITES[ancien ?? ''] ?? ancien} → ${PRIORITES[nouveau ?? ''] ?? nouveau}`;
    case 'paiement': return `Paiement reçu : ${fmtFcfa(Number(nouveau))} (${MODES_PAIEMENT[ancien ?? ''] ?? ancien})`;
    case 'paiement_annule': return `Paiement annulé : ${fmtFcfa(Number(nouveau))} (reçu ${ancien})`;
    default: return type;
  }
};
