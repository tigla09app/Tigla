export type Formule = {
  code: string; nom: string; description: string | null; ordre: number;
  prix_mensuel: number | null; prix_trimestriel: number | null; prix_annuel: number | null;
  max_clients: number | null; max_commandes_mois: number | null; max_photos: number | null; max_utilisateurs: number | null;
  fonctionnalites: Record<string, boolean>;
};
export type AbonnementLigne = { formule: string; periodicite: string | null; statut: string; debut: string; fin: string | null; essai_fin: string | null };

export type Droits = {
  disponible: boolean;                       // false tant que la migration 012 n'est pas exécutée : aucune restriction
  effective: string;                         // formule réellement applicable aujourd'hui
  formule: Formule | null;
  souscrite: string | null;                  // formule inscrite à l'abonnement (peut différer si expiré)
  statut: 'essai' | 'actif' | 'expire' | 'suspendu' | 'annule' | 'aucun';
  periodicite: string | null;
  fin: string | null;
  joursRestants: number | null;
  fonctionnalites: Record<string, boolean>;
};

export const PERIODICITES: Record<string, string> = { mensuel: 'Mensuel', trimestriel: 'Trimestriel', annuel: 'Annuel' };
export const DUREES: Record<string, string> = { mensuel: 'par mois', trimestriel: 'par trimestre', annuel: 'par an' };
export const STATUTS_ABO: Record<string, string> = { essai: 'Période d’essai', actif: 'Actif', expire: 'Expiré', suspendu: 'Suspendu', annule: 'Annulé', aucun: 'Aucun' };
export const FONCTIONNALITES: Record<string, string> = { calendrier: 'Calendrier et alertes de surcharge', paiements: 'Paiements, soldes et reçus', notifications: 'Notifications et rappels automatiques' };

const jours = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

export function calculerDroits(abo: AbonnementLigne | null | undefined, formules: Formule[], aujourdhui: string): Droits {
  if (!formules.length || !abo) {
    return { disponible: false, effective: 'professionnelle', formule: null, souscrite: null, statut: 'aucun', periodicite: null, fin: null, joursRestants: null, fonctionnalites: { calendrier: true, paiements: true, notifications: true } };
  }
  const valide = (abo.statut === 'essai' || abo.statut === 'actif') && (!abo.fin || abo.fin >= aujourdhui);
  const effective = valide ? abo.formule : 'decouverte';
  const formule = formules.find((f) => f.code === effective) ?? null;
  const statut = !valide && (abo.statut === 'essai' || abo.statut === 'actif') ? 'expire' : (abo.statut as Droits['statut']);
  return {
    disponible: true, effective, formule, souscrite: abo.formule, statut, periodicite: abo.periodicite, fin: abo.fin,
    joursRestants: abo.fin ? jours(aujourdhui, abo.fin) : null,
    fonctionnalites: formule?.fonctionnalites ?? {},
  };
}

export const prixFormule = (f: Formule, periodicite: string) => (periodicite === 'mensuel' ? f.prix_mensuel : periodicite === 'trimestriel' ? f.prix_trimestriel : f.prix_annuel);
export const limite = (n: number | null) => (n === null ? 'Illimité' : n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' '));

/** Message d'alerte affiché en haut de l'application selon l'état de l'abonnement. */
export function bandeauAbonnement(d: Droits): { ton: 'warn' | 'danger'; texte: string } | null {
  if (!d.disponible) return null;
  const j = d.joursRestants;
  if (d.statut === 'suspendu') return { ton: 'danger', texte: 'Votre abonnement est suspendu. Contactez l’assistance.' };
  if (d.statut === 'expire') return { ton: 'danger', texte: 'Votre abonnement a expiré : la formule Découverte est appliquée.' };
  if (d.statut === 'essai' && j !== null && j <= 7) return { ton: 'warn', texte: j <= 0 ? 'Votre période d’essai se termine aujourd’hui.' : `Votre période d’essai se termine dans ${j} jour${j > 1 ? 's' : ''}.` };
  if (d.statut === 'actif' && j !== null && j <= 7) return { ton: 'warn', texte: j <= 0 ? 'Votre abonnement expire aujourd’hui.' : `Votre abonnement expire dans ${j} jour${j > 1 ? 's' : ''}.` };
  return null;
}
