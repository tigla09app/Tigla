'use server';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { lisible } from '@/lib/permissions';
import { estUuid } from '@/lib/clients';
import { fmtFcfa, MODES_PAIEMENT } from '@/lib/commandes';

export type PaiementState = { error?: string; success?: string; recuId?: string } | null;

export async function enregistrerPaiement(_: PaiementState, fd: FormData): Promise<PaiementState> {
  const { supabase, membre, droits } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  if (droits.fonctionnalites.paiements === false) return { error: 'Le suivi des paiements n’est pas inclus dans votre formule actuelle.' };

  const commandeId = String(fd.get('commande_id') ?? '');
  if (!estUuid(commandeId)) return { error: 'Commande introuvable.' };
  const montant = Math.round(Number(String(fd.get('montant') ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')));
  if (!isFinite(montant) || montant <= 0) return { error: 'Saisissez un montant supérieur à 0.' };
  const mode = String(fd.get('mode') ?? '');
  if (!(mode in MODES_PAIEMENT)) return { error: 'Choisissez un mode de paiement.' };
  const date = String(fd.get('paye_le') ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) return { error: 'La date du paiement est invalide.' };
  if (Date.parse(date) > Date.now() + 36 * 3600 * 1000) return { error: 'La date du paiement ne peut pas être dans le futur.' };

  const { data: f } = await supabase.from('v_commandes_finance').select('prix_total, total_paye, solde, statut, nb_paiements').eq('commande_id', commandeId).maybeSingle();
  if (!f) return { error: 'Commande introuvable.' };
  if (f.statut === 'annulee') return { error: 'Cette commande est annulée : aucun paiement possible.' };
  if (f.prix_total <= 0) return { error: 'Renseignez d’abord le prix de la commande (bouton Modifier).' };
  if (montant > f.solde) return { error: `Le montant dépasse le solde restant (${fmtFcfa(f.solde)}).` };

  const nature = montant === f.solde ? 'solde' : f.nb_paiements === 0 ? 'avance' : 'versement';
  const { data, error } = await supabase.from('paiements').insert({
    atelier_id: membre.atelier.id, commande_id: commandeId, montant, mode, nature, paye_le: date,
    reference_transaction: String(fd.get('reference_transaction') ?? '').trim().slice(0, 60) || null,
    note: String(fd.get('note') ?? '').trim().slice(0, 300) || null,
  }).select('id, numero_recu').single();
  if (error || !data) return { error: lisible(error?.message) ?? 'Enregistrement impossible.' };

  revalidatePath(`/commandes/${commandeId}`); revalidatePath('/paiements'); revalidatePath('/tableau-de-bord');
  return { success: `Paiement de ${fmtFcfa(montant)} enregistré (reçu ${data.numero_recu}).`, recuId: data.id };
}

export async function annulerPaiement(fd: FormData) {
  const { supabase, user, membre } = await getContexte();
  if (!membre) return;
  const id = String(fd.get('id') ?? '');
  const motif = String(fd.get('motif') ?? '').trim().slice(0, 200);
  if (!estUuid(id) || motif.length < 3) return;
  const { data } = await supabase.from('paiements')
    .update({ annule_le: new Date().toISOString(), annule_motif: motif, annule_par: user.id })
    .eq('id', id).is('annule_le', null).select('commande_id').maybeSingle();
  if (data) { revalidatePath(`/commandes/${data.commande_id}`); revalidatePath('/paiements'); revalidatePath('/tableau-de-bord'); }
}
