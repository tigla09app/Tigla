'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { lisible } from '@/lib/permissions';

export type EquipeState = { error?: string; success?: string; lien?: string; message?: string } | null;
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const droitsDe = (fd: FormData) => ({
  clients_ecriture: fd.get('clients_ecriture') === 'on', commandes_ecriture: fd.get('commandes_ecriture') === 'on',
  avancement: fd.get('avancement') === 'on', paiements: fd.get('paiements') === 'on',
});
export const baseSite = () => process.env.NEXT_PUBLIC_SITE_URL || headers().get('origin') || 'https://tigla.vercel.app';

export async function creerInvitation(_: EquipeState, fd: FormData): Promise<EquipeState> {
  const { supabase, membre, permissions, profil } = await getContexte();
  if (!membre || !permissions.equipe) return { error: 'Seul le responsable de l’atelier peut inviter des personnes.' };
  const role = txt(fd, 'role') === 'gestionnaire' ? 'gestionnaire' : 'collaborateur';
  const { data, error } = await supabase.rpc('creer_invitation', { p_email: txt(fd, 'email'), p_role: role, p_permissions: droitsDe(fd) });
  if (error) return { error: lisible(error.message).includes('does not exist') ? 'Exécutez la migration 014 sur Supabase.' : lisible(error.message) };
  revalidatePath('/equipe');
  const lien = `${baseSite()}/invitation/${data}`;
  return {
    success: 'Invitation créée. Envoyez le lien à la personne : il est valable 7 jours.', lien,
    message: `Bonjour, ${profil?.nom_complet || 'le responsable'} vous invite à rejoindre l’atelier « ${membre.atelier.nom} » sur Tiigla. Ouvrez ce lien pour accepter : ${lien}`,
  };
}

export async function annulerInvitation(_: EquipeState, fd: FormData): Promise<EquipeState> {
  const { supabase, permissions } = await getContexte();
  if (!permissions.equipe) return { error: 'Action réservée au responsable.' };
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Invitation introuvable.' };
  const { error } = await supabase.rpc('annuler_invitation', { p_id: id });
  if (error) return { error: lisible(error.message) };
  revalidatePath('/equipe');
  return { success: 'Invitation annulée.' };
}

export async function modifierMembre(_: EquipeState, fd: FormData): Promise<EquipeState> {
  const { supabase, permissions } = await getContexte();
  if (!permissions.equipe) return { error: 'Action réservée au responsable.' };
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Membre introuvable.' };
  const { error } = await supabase.rpc('modifier_membre', {
    p_membre: id, p_role: txt(fd, 'role') === 'gestionnaire' ? 'gestionnaire' : 'collaborateur', p_permissions: droitsDe(fd), p_actif: txt(fd, 'actif') !== '0',
  });
  if (error) return { error: lisible(error.message) };
  revalidatePath('/equipe');
  return { success: txt(fd, 'actif') === '0' ? 'Accès suspendu pour ce membre.' : 'Membre mis à jour.' };
}

export async function accepterInvitation(_: EquipeState, fd: FormData): Promise<EquipeState> {
  const jeton = txt(fd, 'jeton');
  if (!/^[a-f0-9]{20,80}$/.test(jeton)) return { error: 'Invitation invalide.' };
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = createClient();
  const { error } = await supabase.rpc('accepter_invitation', { p_jeton: jeton });
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 014 sur Supabase.' : error.message };
  revalidatePath('/', 'layout');
  redirect('/tableau-de-bord');
}
