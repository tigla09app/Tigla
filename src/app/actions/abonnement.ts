'use server';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';

export async function demanderFormule(formule: string, periodicite: string): Promise<{ error?: string; resultat?: 'applique' | 'demande' }> {
  const { supabase, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  const { data, error } = await supabase.rpc('choisir_formule', { p_formule: formule, p_periodicite: periodicite });
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 012 sur Supabase.' : error.message };
  revalidatePath('/', 'layout');
  return { resultat: data as 'applique' | 'demande' };
}
