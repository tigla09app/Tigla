'use server';
import { getContexte } from '@/lib/session';
import { commandesPeriode } from '@/lib/calendrier';
import { calculerCharges, niveauCharge, proposerDates, type Niveau } from '@/lib/charge';
import { ajouterJours } from '@/lib/dates';

export type VerifCharge = {
  error?: string; capacite?: number; existant?: { commandes: number; points: number }; total?: number; niveau?: Niveau;
  alternatives?: { date: string; points: number }[];
} | null;

/** Contrôle la charge d'une journée avant de promettre une date de livraison. */
export async function verifierCharge(d: { date: string; points: number; exclure?: string }): Promise<VerifCharge> {
  const { supabase, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return null;
  const capacite = (membre.atelier as any).capacite_jour ?? 8;
  const ajout = Math.max(0, Math.min(500, Number(d.points) || 0));

  const commandes = await commandesPeriode(supabase, membre.atelier.id, d.date, ajouterJours(d.date, 22));
  const charges = calculerCharges(commandes, d.exclure ?? null);
  const existant = charges[d.date] ?? { commandes: 0, vetements: 0, points: 0 };
  const total = Math.round((existant.points + ajout) * 10) / 10;
  const niveau = niveauCharge(total, capacite);
  return {
    capacite, existant: { commandes: existant.commandes, points: existant.points }, total, niveau,
    alternatives: niveau === 'chargee' || niveau === 'surcharge' ? proposerDates(charges, d.date, capacite, ajout) : [],
  };
}
