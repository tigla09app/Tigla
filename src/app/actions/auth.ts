'use server';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

type FormState = { error?: string; success?: string } | null;

const txt = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

const suiteSure = (v: string) => (/^\/invitation\/[a-f0-9]{20,80}$/.test(v) ? v : '');

function origine() {
  return headers().get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

function traduire(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Email ou mot de passe incorrect.';
  if (m.includes('email not confirmed')) return 'Confirmez d’abord votre email grâce au lien reçu.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Un compte existe déjà avec cet email.';
  if (m.includes('at least')) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
  if (m.includes('same password') || m.includes('different from the old')) return 'Choisissez un mot de passe différent de l’ancien.';
  if (m.includes('session missing') || m.includes('not authenticated')) return 'Ce lien n’est plus valide. Demandez un nouveau lien de réinitialisation.';
  if (m.includes('error sending') || m.includes('smtp')) return 'L’email n’a pas pu être envoyé pour le moment. Réessayez dans quelques minutes ou contactez-nous.';
  if (m.includes('invalid email')) return 'Cette adresse email n’est pas valide.';
  return msg;
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: txt(fd, 'email'), password: String(fd.get('password') ?? '') });
  if (error) return { error: traduire(error.message) };
  redirect(suiteSure(txt(fd, 'suite')) || '/tableau-de-bord');
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get('password') ?? '');
  if (password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères.' };
  if (password !== String(fd.get('confirmation') ?? '')) return { error: 'Les deux mots de passe ne sont pas identiques.' };
  if (fd.get('accepte') !== 'on') return { error: 'Vous devez accepter les conditions d’utilisation et la politique de confidentialité.' };

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email: txt(fd, 'email'),
    password,
    options: {
      data: { nom_complet: txt(fd, 'nom_complet'), telephone: txt(fd, 'telephone') },
      emailRedirectTo: `${origine()}/auth/callback?next=${encodeURIComponent(suiteSure(txt(fd, 'suite')) || '/onboarding')}`,
    },
  });
  if (error) return { error: traduire(error.message) };
  if (data.session) redirect(suiteSure(txt(fd, 'suite')) || '/onboarding');
  return { success: 'Compte créé. Ouvrez l’email de confirmation que nous venons de vous envoyer, puis cliquez sur le lien pour continuer.' };
}

export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(txt(fd, 'email'), {
    redirectTo: `${origine()}/auth/callback?next=/reinitialiser`,
  });
  if (error) return { error: traduire(error.message) };
  return { success: 'Si un compte existe avec cet email, un lien de réinitialisation vient d’être envoyé.' };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get('password') ?? '');
  if (password.length < 8) return { error: 'Le mot de passe doit contenir au moins 8 caractères.' };
  if (password !== String(fd.get('confirmation') ?? '')) return { error: 'Les deux mots de passe ne sont pas identiques.' };
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: traduire(error.message) };
  redirect('/tableau-de-bord');
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  // Par sécurité : suppression explicite des cookies de session
  const jar = cookies();
  jar.getAll().filter((c) => c.name.startsWith('sb-')).forEach((c) => jar.delete(c.name));
  redirect('/connexion');
}

export async function creerAtelier(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { error } = await supabase.rpc('creer_atelier', {
    p_nom: txt(fd, 'nom'),
    p_type: txt(fd, 'type') || 'independant',
    p_ville: txt(fd, 'ville') || null,
    p_telephone: txt(fd, 'telephone') || null,
  });
  if (error) return { error: error.message };
  redirect('/tableau-de-bord?bienvenue=1');
}

export async function modifierAtelier(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const nom = txt(fd, 'nom');
  if (nom.length < 2) return { error: 'Le nom de l’atelier doit contenir au moins 2 caractères.' };
  const capacite = Math.round(Number(txt(fd, 'capacite_jour')));
  if (txt(fd, 'capacite_jour') && (!isFinite(capacite) || capacite < 1 || capacite > 100)) return { error: 'La capacité par jour doit être comprise entre 1 et 100 points.' };
  const { data, error } = await supabase
    .from('ateliers')
    .update({ nom, ville: txt(fd, 'ville') || null, telephone: txt(fd, 'telephone') || null, ...(capacite ? { capacite_jour: capacite } : {}) })
    .eq('id', txt(fd, 'id'))
    .select('id');
  if (error) return { error: 'Modification impossible : ' + error.message };
  if (!data || data.length === 0) return { error: 'Vous n’avez pas les droits pour modifier cet atelier.' };
  revalidatePath('/', 'layout');
  return { success: 'Informations de l’atelier enregistrées.' };
}

export async function modifierProfil(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion');
  const { error } = await supabase
    .from('profils')
    .update({ nom_complet: txt(fd, 'nom_complet'), telephone: txt(fd, 'telephone') || null })
    .eq('id', user.id);
  if (error) return { error: 'Modification impossible : ' + error.message };
  revalidatePath('/', 'layout');
  return { success: 'Profil enregistré.' };
}
