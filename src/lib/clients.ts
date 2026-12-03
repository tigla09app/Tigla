export const CATEGORIES: Record<string, string> = { femme: 'Femme', homme: 'Homme', enfant: 'Enfant' };
export const RELATIONS: Record<string, string> = {
  conjoint: 'Conjoint(e)',
  enfant: 'Enfant',
  parent: 'Parent',
  frere_soeur: 'Frère ou sœur',
  autre: 'Autre proche',
};

/** Clé de comparaison d’un numéro : 8 derniers chiffres (ignore +226, espaces et tirets). */
export function cleTelephone(t: string | null | undefined): string | null {
  const d = (t ?? '').replace(/\D/g, '');
  return d.length >= 8 ? d.slice(-8) : null;
}

export const initiales = (prenom: string, nom: string) =>
  `${prenom?.[0] ?? ''}${nom?.[0] ?? ''}`.toUpperCase() || '?';

export const estUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export type Doublon = { id: string; nom: string; prenom: string; telephone: string | null; raison: 'telephone' | 'nom' };
export type ClientState = { error?: string; doublons?: Doublon[]; peutForcer?: boolean } | null;
