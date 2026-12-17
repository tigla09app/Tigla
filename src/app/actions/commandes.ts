'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { lisible } from '@/lib/permissions';
import { estUuid } from '@/lib/clients';
import { PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { STATUT } from '@/lib/statuts';
import { COMPLEXITES } from '@/lib/charge';

type FormState = { error?: string; success?: string } | null;
const dateValide = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));

export async function enregistrerCommande(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const atelierId = membre.atelier.id;

  let p: any;
  try { p = JSON.parse(String(fd.get('payload') ?? '')); } catch { return { error: 'Les données envoyées sont invalides. Rechargez la page.' }; }

  const id = p.id ? String(p.id) : '';
  if (id && !estUuid(id)) return { error: 'Commande introuvable.' };
  const clientId = String(p.client_id ?? '');
  if (!estUuid(clientId)) return { error: 'Choisissez le client pour qui la commande est faite.' };

  const vetements: { id?: string; type: string; libelle: string | null; complexite: string; temps_estime_heures: number | null }[] = [];
  for (const v of (Array.isArray(p.vetements) ? p.vetements : []).slice(0, 20)) {
    const type = String(v?.type ?? 'autre');
    if (!(type in TYPES_VETEMENT)) return { error: 'Type de vêtement invalide.' };
    const complexite = String(v?.complexite ?? 'moyenne') in COMPLEXITES ? String(v.complexite) : 'moyenne';
    const h = Number(String(v?.heures ?? '').replace(',', '.'));
    if (String(v?.heures ?? '').trim() !== '' && (!isFinite(h) || h <= 0 || h > 200)) return { error: 'Le temps estimé d’un vêtement n’est pas valide (entre 0,5 et 200 heures).' };
    vetements.push({ id: v?.id && estUuid(String(v.id)) ? String(v.id) : undefined, type, libelle: String(v?.libelle ?? '').trim().slice(0, 80) || null, complexite, temps_estime_heures: String(v?.heures ?? '').trim() === '' ? null : Math.round(h * 10) / 10 });
  }
  if (vetements.length === 0) return { error: 'Ajoutez au moins un vêtement à la commande.' };

  if (!dateValide(p.date_reception)) return { error: 'La date de réception est invalide.' };
  if (!dateValide(p.date_livraison)) return { error: 'Indiquez la date de livraison prévue.' };
  if (p.date_livraison < p.date_reception) return { error: 'La livraison ne peut pas être avant la réception.' };
  const essayage = p.date_essayage ? String(p.date_essayage) : null;
  if (essayage && !dateValide(essayage)) return { error: 'La date d’essayage est invalide.' };

  const prix = Math.round(Number(String(p.prix ?? '0').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')));
  if (!isFinite(prix) || prix < 0 || prix > 1_000_000_000) return { error: 'Le prix n’est pas valide.' };
  const priorite = p.priorite in PRIORITES ? p.priorite : 'normale';

  const champs = {
    date_reception: p.date_reception, date_livraison_prevue: p.date_livraison, date_essayage: essayage,
    prix_total: prix, priorite, observations: String(p.observations ?? '').trim().slice(0, 1000) || null,
  };

  if (!id) {
    const { data: cmd, error } = await supabase.from('commandes').insert({ ...champs, atelier_id: atelierId, client_id: clientId }).select('id').single();
    if (error || !cmd) return { error: 'Création impossible : ' + (lisible(error?.message) ?? 'erreur inconnue') };
    const { error: e2 } = await supabase.from('vetements').insert(vetements.map((v) => ({ type: v.type, libelle: v.libelle, complexite: v.complexite, temps_estime_heures: v.temps_estime_heures, atelier_id: atelierId, commande_id: cmd.id })));
    if (e2) return { error: 'Les vêtements n’ont pas pu être enregistrés : ' + lisible(e2.message) };
    revalidatePath('/commandes'); revalidatePath('/tableau-de-bord');
    redirect(`/commandes/${cmd.id}?nouvelle=1`);
  }

  const { data: actuelle, error: e0 } = await supabase.from('commandes').select('id, statut').eq('id', id).maybeSingle();
  if (e0 || !actuelle) return { error: 'Commande introuvable.' };
  const { error: e1 } = await supabase.from('commandes').update(champs).eq('id', id);
  if (e1) return { error: 'Modification impossible : ' + lisible(e1.message) };

  const { data: existants } = await supabase.from('vetements').select('id').eq('commande_id', id);
  const garder = new Set(vetements.filter((v) => v.id).map((v) => v.id));
  const aSupprimer = (existants ?? []).map((v) => v.id).filter((x) => !garder.has(x));
  if (aSupprimer.length) await supabase.from('vetements').delete().in('id', aSupprimer);
  for (const v of vetements.filter((x) => x.id)) await supabase.from('vetements').update({ type: v.type, libelle: v.libelle, complexite: v.complexite, temps_estime_heures: v.temps_estime_heures }).eq('id', v.id!);
  const nouveaux = vetements.filter((v) => !v.id);
  if (nouveaux.length) await supabase.from('vetements').insert(nouveaux.map((v) => ({ type: v.type, libelle: v.libelle, complexite: v.complexite, temps_estime_heures: v.temps_estime_heures, atelier_id: atelierId, commande_id: id, statut: actuelle.statut })));

  revalidatePath('/commandes'); revalidatePath(`/commandes/${id}`); revalidatePath('/tableau-de-bord');
  redirect(`/commandes/${id}`);
}

export async function changerStatutCommande(fd: FormData) {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const id = String(fd.get('id') ?? ''); const statut = String(fd.get('statut') ?? '');
  if (!estUuid(id) || !(statut in STATUT)) return;

  const maj: Record<string, unknown> = { statut, livree_le: statut === 'livree' ? new Date().toISOString() : null, annulee_le: statut === 'annulee' ? new Date().toISOString() : null };
  const { error } = await supabase.from('commandes').update(maj).eq('id', id);
  if (error) return;
  // Les vêtements suivent la commande (sauf ceux annulés individuellement)
  await supabase.from('vetements').update({ statut }).eq('commande_id', id).neq('statut', 'annulee');
  revalidatePath(`/commandes/${id}`); revalidatePath('/commandes'); revalidatePath('/tableau-de-bord');
}

export async function changerStatutVetement(fd: FormData) {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const id = String(fd.get('id') ?? ''); const statut = String(fd.get('statut') ?? ''); const commande = String(fd.get('commande_id') ?? '');
  if (!estUuid(id) || !(statut in STATUT)) return;
  await supabase.from('vetements').update({ statut }).eq('id', id);
  if (estUuid(commande)) revalidatePath(`/commandes/${commande}`);
}

type Element = { commande_id: string; type: 'tissu' | 'modele'; chemin: string | null; couleur?: string; description?: string; quantite?: string; origine?: string };

export async function ajouterElement(d: Element): Promise<{ error?: string }> {
  const { supabase, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  if (!estUuid(d.commande_id) || !['tissu', 'modele'].includes(d.type)) return { error: 'Données invalides.' };
  if (d.chemin && !d.chemin.startsWith(`ateliers/${membre.atelier.id}/commandes/${d.commande_id}/`)) return { error: 'Chemin de photo invalide.' };
  const description = (d.description ?? '').trim().slice(0, 500) || null;
  if (!d.chemin && !description) return { error: 'Ajoutez une photo ou une description.' };

  const { error } = await supabase.from('commande_elements').insert({
    atelier_id: membre.atelier.id, commande_id: d.commande_id, type: d.type, chemin: d.chemin,
    couleur: d.type === 'tissu' ? (d.couleur ?? '').trim().slice(0, 40) || null : null,
    description,
    quantite: d.type === 'tissu' ? (d.quantite ?? '').trim().slice(0, 40) || null : null,
    origine: d.type === 'tissu' && (d.origine === 'client' || d.origine === 'atelier') ? d.origine : null,
  });
  if (error) return { error: 'Enregistrement impossible : ' + lisible(error.message) };
  revalidatePath(`/commandes/${d.commande_id}`);
  return {};
}

export async function supprimerElement(fd: FormData) {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const id = String(fd.get('id') ?? '');
  if (!estUuid(id)) return;
  const { data: el } = await supabase.from('commande_elements').select('chemin, commande_id').eq('id', id).maybeSingle();
  if (!el) return;
  await supabase.from('commande_elements').delete().eq('id', id);
  if (el.chemin) await supabase.storage.from('medias').remove([el.chemin]);
  revalidatePath(`/commandes/${el.commande_id}`);
}

async function changerArchivageCommande(fd: FormData, archiver: boolean) {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const id = String(fd.get('id') ?? '');
  if (!estUuid(id)) return;
  let q = supabase.from('commandes').update({ archive_le: archiver ? new Date().toISOString() : null }).eq('id', id);
  if (archiver) q = q.in('statut', ['livree', 'annulee']); // seules les commandes terminées s'archivent
  await q;
  revalidatePath(`/commandes/${id}`); revalidatePath('/commandes'); revalidatePath('/tableau-de-bord');
}
export async function archiverCommande(fd: FormData) { await changerArchivageCommande(fd, true); }
export async function restaurerCommande(fd: FormData) { await changerArchivageCommande(fd, false); }
