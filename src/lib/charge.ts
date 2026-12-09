/** Mesure de la charge de travail : 1 point ≈ 2 heures de travail. */
export const COMPLEXITES: Record<string, string> = { simple: 'Simple', moyenne: 'Moyenne', complexe: 'Complexe' };
const POINTS: Record<string, number> = { simple: 1, moyenne: 2, complexe: 3 };

export function pointsVetement(v: { complexite?: string | null; temps_estime_heures?: number | string | null }): number {
  const h = Number(v.temps_estime_heures);
  if (h > 0) return Math.round((h / 2) * 10) / 10;
  return POINTS[v.complexite ?? 'moyenne'] ?? 2;
}

export type Niveau = 'libre' | 'normale' | 'chargee' | 'surcharge';
export function niveauCharge(points: number, capacite: number): Niveau {
  if (points <= 0) return 'libre';
  const r = points / Math.max(1, capacite);
  return r > 1 ? 'surcharge' : r >= 0.7 ? 'chargee' : 'normale';
}
export const STYLE_NIVEAU: Record<Niveau, { label: string; classes: string; barre: string }> = {
  libre: { label: 'Journée libre', classes: 'bg-surface2 text-muted', barre: 'bg-line' },
  normale: { label: 'Charge normale', classes: 'bg-success/15 text-success', barre: 'bg-success' },
  chargee: { label: 'Journée chargée', classes: 'bg-warn/15 text-warn', barre: 'bg-warn' },
  surcharge: { label: 'Surcharge', classes: 'bg-danger/15 text-danger', barre: 'bg-danger' },
};

export type ChargeJour = { commandes: number; vetements: number; points: number };
type CommandeCharge = { id: string; date_livraison_prevue: string | null; statut: string; vetements?: { complexite?: string | null; temps_estime_heures?: any; statut: string }[] };

/** Regroupe les commandes non clôturées par jour de livraison. */
export function calculerCharges(commandes: CommandeCharge[], exclure?: string | null): Record<string, ChargeJour> {
  const r: Record<string, ChargeJour> = {};
  for (const c of commandes) {
    if (!c.date_livraison_prevue || c.id === exclure || c.statut === 'livree' || c.statut === 'annulee') continue;
    const j = (r[c.date_livraison_prevue] ??= { commandes: 0, vetements: 0, points: 0 });
    j.commandes += 1;
    for (const v of c.vetements ?? []) {
      if (v.statut === 'livree' || v.statut === 'annulee') continue;
      j.vetements += 1; j.points += pointsVetement(v);
    }
  }
  for (const k of Object.keys(r)) r[k].points = Math.round(r[k].points * 10) / 10;
  return r;
}

/** Propose les prochaines dates où la nouvelle commande tient dans la capacité. */
export function proposerDates(charges: Record<string, ChargeJour>, apres: string, capacite: number, ajout: number, n = 3, horizon = 21): { date: string; points: number }[] {
  const out: { date: string; points: number }[] = [];
  const d = new Date(apres + 'T00:00:00Z');
  for (let i = 1; i <= horizon && out.length < n; i++) {
    d.setUTCDate(d.getUTCDate() + 1);
    const iso = d.toISOString().slice(0, 10);
    const p = charges[iso]?.points ?? 0;
    if (p + ajout <= capacite * 0.85) out.push({ date: iso, points: p });
  }
  return out;
}
