'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';

type Retour = { error?: string; success?: string } | null;

export async function enregistrerAbonnement(a: { endpoint: string; p256dh: string; auth: string; ua?: string }): Promise<{ error?: string }> {
  const { supabase } = await getContexte();
  if (!a.endpoint?.startsWith('https://') || !a.p256dh || !a.auth) return { error: 'Abonnement invalide.' };
  const { error } = await supabase.rpc('enregistrer_abonnement_push', { p_endpoint: a.endpoint, p_p256dh: a.p256dh, p_auth: a.auth, p_ua: a.ua ?? null });
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 010 sur Supabase.' : error.message };
  return {};
}

export async function supprimerAbonnement(endpoint: string): Promise<void> {
  const { supabase, user } = await getContexte();
  await supabase.from('abonnements_push').delete().eq('endpoint', endpoint).eq('user_id', user.id);
}

export async function enregistrerPreferences(_: Retour, fd: FormData): Promise<Retour> {
  const { supabase, user } = await getContexte();
  const cases = ['j7', 'j3', 'j1', 'j0', 'retard', 'essayage', 'solde'];
  const ligne: Record<string, unknown> = { user_id: user.id, modifie_le: new Date().toISOString() };
  for (const c of cases) ligne[c] = fd.get(c) === 'on';
  const { error } = await supabase.from('preferences_notifications').upsert(ligne, { onConflict: 'user_id' });
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 010 sur Supabase.' : 'Enregistrement impossible : ' + error.message };
  revalidatePath('/parametres');
  return { success: 'Préférences enregistrées.' };
}

/** Marque une alerte comme lue puis ouvre la page concernée. */
export async function ouvrirNotification(fd: FormData) {
  const { supabase, user } = await getContexte();
  const id = String(fd.get('id') ?? '');
  if (!estUuid(id)) redirect('/notifications');
  const { data } = await supabase.from('notifications').update({ lue_le: new Date().toISOString() }).eq('id', id).eq('user_id', user.id).select('lien').maybeSingle();
  revalidatePath('/', 'layout');
  const lien = data?.lien;
  redirect(lien && lien.startsWith('/') ? lien : '/notifications');
}

export async function toutMarquerLu() {
  const { supabase, user } = await getContexte();
  await supabase.from('notifications').update({ lue_le: new Date().toISOString() }).eq('user_id', user.id).is('lue_le', null);
  revalidatePath('/', 'layout');
}
