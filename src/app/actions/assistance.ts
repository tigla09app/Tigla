'use server';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';

type FormState = { error?: string; success?: string } | null;

export async function envoyerAssistance(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  const sujet = String(fd.get('sujet') ?? '').trim(), message = String(fd.get('message') ?? '').trim();
  if (sujet.length < 3) return { error: 'Indiquez un sujet (3 caractères au minimum).' };
  if (message.length < 5) return { error: 'Décrivez votre demande (5 caractères au minimum).' };
  const { error } = await supabase.from('assistance').insert({ atelier_id: membre.atelier.id, user_id: user.id, sujet: sujet.slice(0, 120), message: message.slice(0, 2000) });
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 013 sur Supabase.' : 'Envoi impossible : ' + error.message };
  revalidatePath('/aide');
  return { success: 'Votre demande est envoyée. Vous recevrez la réponse ici et dans vos alertes.' };
}
