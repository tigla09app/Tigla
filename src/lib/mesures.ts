/** Catalogue des mesures (en cm). Les clés sont communes à tous les modèles pour conserver les valeurs en changeant de modèle. */
export const CHAMPS: Record<string, string> = {
  poitrine: 'Tour de poitrine',
  taille: 'Tour de taille',
  bassin: 'Tour de bassin',
  epaules: 'Largeur d’épaules',
  cou: 'Tour de cou',
  bras: 'Tour de bras',
  poignet: 'Tour de poignet',
  manche: 'Longueur de manche',
  hauteur_poitrine: 'Hauteur de poitrine',
  ecart_poitrine: 'Écart de poitrine',
  long_buste: 'Longueur devant (buste)',
  long_dos: 'Longueur du dos',
  long_haut: 'Longueur du haut / boubou',
  long_robe: 'Longueur de robe',
  long_jupe: 'Longueur de jupe',
  long_pantalon: 'Longueur de pantalon',
  cuisse: 'Tour de cuisse',
  entrejambe: 'Entrejambe',
  bas_pantalon: 'Bas de pantalon',
  stature: 'Hauteur de la personne',
};
export const ORDRE = Object.keys(CHAMPS);

export const MODELES: Record<string, { label: string; champs: string[] }> = {
  femme: { label: 'Femme', champs: ['poitrine', 'taille', 'bassin', 'epaules', 'cou', 'bras', 'manche', 'hauteur_poitrine', 'ecart_poitrine', 'long_buste', 'long_dos', 'long_robe', 'long_jupe', 'long_pantalon', 'cuisse'] },
  homme: { label: 'Homme', champs: ['cou', 'epaules', 'poitrine', 'taille', 'bassin', 'bras', 'poignet', 'manche', 'long_haut', 'long_pantalon', 'cuisse', 'entrejambe', 'bas_pantalon'] },
  enfant: { label: 'Enfant', champs: ['stature', 'cou', 'epaules', 'poitrine', 'taille', 'bassin', 'manche', 'long_robe', 'long_haut', 'long_pantalon'] },
  personnalise: { label: 'Personnalisé', champs: [] },
};

export type FicheMesures = {
  id: string;
  modele: string;
  mesures: Record<string, number>;
  champs_perso: { label: string; valeur: number }[];
  prise_le: string;
  note: string | null;
};

/** Convertit « 92,5 » ou 92.5 en nombre (1 décimale). Renvoie null si invalide. */
export function parseMesure(v: unknown): number | null {
  const n = Number(String(v ?? '').trim().replace(',', '.'));
  if (!isFinite(n) || n <= 0 || n > 500) return null;
  return Math.round(n * 10) / 10;
}

export const fmt = (n: number) => String(n).replace('.', ',');

export function delta(actuelle: number, precedente?: number): string | null {
  if (precedente === undefined || actuelle === precedente) return null;
  const d = Math.round((actuelle - precedente) * 10) / 10;
  return (d > 0 ? '+' : '−') + fmt(Math.abs(d));
}
