'use server';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';

type Cible = 'profil' | 'atelier';
type Retour = { error?: string };

export async function definirPhoto(cible: Cible, chemin: string): Promise<Retour> {
  const { supabase, user, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  const atelierId = membre.atelier.id;

  if (cible === 'profil') {
    if (!chemin.startsWith(`profils/${user.id}/`)) return { error: 'Chemin de photo invalide.' };
    const ancien = (await supabase.from('profils').select('photo_path').eq('id', user.id).maybeSingle()).data?.photo_path;
    const { error } = await supabase.from('profils').update({ photo_path: chemin }).eq('id', user.id);
    if (error) return { error: 'Enregistrement impossible : ' + error.message };
    if (ancien) await supabase.storage.from('avatars').remove([ancien]);
  } else {
    if (!chemin.startsWith(`ateliers/${atelierId}/`)) return { error: 'Chemin de logo invalide.' };
    const ancien = membre.atelier.logo_path;
    const { data, error } = await supabase.from('ateliers').update({ logo_path: chemin }).eq('id', atelierId).select('id');
    if (error) return { error: 'Enregistrement impossible : ' + error.message };
    if (!data?.length) return { error: 'Seuls le responsable et les gestionnaires peuvent changer le logo.' };
    if (ancien) await supabase.storage.from('avatars').remove([ancien]);
  }
  revalidatePath('/', 'layout');
  return {};
}

export async function retirerPhoto(cible: Cible): Promise<Retour> {
  const { supabase, user, membre } = await getContexte();
  if (!membre) return { error: 'Atelier introuvable.' };
  if (cible === 'profil') {
    const ancien = (await supabase.from('profils').select('photo_path').eq('id', user.id).maybeSingle()).data?.photo_path;
    await supabase.from('profils').update({ photo_path: null }).eq('id', user.id);
    if (ancien) await supabase.storage.from('avatars').remove([ancien]);
  } else {
    const ancien = membre.atelier.logo_path;
    const { data } = await supabase.from('ateliers').update({ logo_path: null }).eq('id', membre.atelier.id).select('id');
    if (!data?.length) return { error: 'Seuls le responsable et les gestionnaires peuvent changer le logo.' };
    if (ancien) await supabase.storage.from('avatars').remove([ancien]);
  }
  revalidatePath('/', 'layout');
  return {};
}
