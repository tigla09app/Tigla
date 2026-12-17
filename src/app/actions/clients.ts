'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { lisible } from '@/lib/permissions';
import { cleTelephone, estUuid, RELATIONS, type ClientState, type Doublon } from '@/lib/clients';

const txt = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const echapper = (s: string) => s.replace(/[\\%_]/g, (m) => '\\' + m);

export async function enregistrerClient(_: ClientState, fd: FormData): Promise<ClientState> {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const atelierId = membre.atelier.id;

  const id = txt(fd, 'id');
  const principalId = txt(fd, 'principal_id');
  const nom = txt(fd, 'nom');
  const prenom = txt(fd, 'prenom');
  const telephone = txt(fd, 'telephone');
  const cle = cleTelephone(telephone);

  if (!nom || !prenom) return { error: 'Le nom et le prénom sont obligatoires.' };
  if (!principalId && !cle) return { error: 'Saisissez un numéro de téléphone valide (8 chiffres minimum).' };
  if (principalId && telephone && !cle) return { error: 'Ce numéro de téléphone n’est pas valide (8 chiffres minimum).' };
  if (principalId && !estUuid(principalId)) return { error: 'Client principal introuvable.' };

  const categorie = ['femme', 'homme', 'enfant'].includes(txt(fd, 'categorie')) ? txt(fd, 'categorie') : 'femme';
  const base = {
    nom, prenom, categorie,
    telephone: telephone || null,
    adresse: txt(fd, 'adresse') || null,
    observations: txt(fd, 'observations') || null,
  };

  // Détection de doublons : même numéro parmi les clients principaux actifs
  if (!principalId && cle) {
    let q = supabase.from('clients').select('id, nom, prenom, telephone')
      .eq('atelier_id', atelierId).is('client_principal_id', null).is('archive_le', null).eq('telephone_cle', cle);
    if (id) q = q.neq('id', id);
    const { data } = await q;
    if (data && data.length > 0) {
      const doublons: Doublon[] = data.map((c: any) => ({ ...c, raison: 'telephone' as const }));
      return { error: 'Ce numéro de téléphone est déjà utilisé par un client. Ouvrez sa fiche, ou ajoutez cette personne comme proche.', doublons };
    }
  }

  // Détection de doublons : même nom et prénom (avertissement, on peut forcer)
  if (!id && !principalId && !fd.get('force')) {
    const [a, b] = await Promise.all([
      supabase.from('clients').select('id, nom, prenom, telephone').eq('atelier_id', atelierId).is('archive_le', null)
        .ilike('nom', echapper(nom)).ilike('prenom', echapper(prenom)),
      supabase.from('clients').select('id, nom, prenom, telephone').eq('atelier_id', atelierId).is('archive_le', null)
        .ilike('nom', echapper(prenom)).ilike('prenom', echapper(nom)),
    ]);
    const trouves = [...(a.data ?? []), ...(b.data ?? [])];
    if (trouves.length > 0) {
      return {
        error: 'Un client portant ce nom existe peut-être déjà. Vérifiez avant de créer une deuxième fiche.',
        doublons: trouves.map((c: any) => ({ ...c, raison: 'nom' as const })),
        peutForcer: true,
      };
    }
  }

  if (id) {
    if (!estUuid(id)) return { error: 'Client introuvable.' };
    const maj: Record<string, unknown> = { ...base };
    const relation = txt(fd, 'relation');
    if (relation && relation in RELATIONS) maj.relation = relation;
    const { error } = await supabase.from('clients').update(maj).eq('id', id);
    if (error) return { error: error.code === '23505' ? 'Ce numéro de téléphone est déjà utilisé par un autre client.' : 'Enregistrement impossible : ' + lisible(error.message) };
    revalidatePath('/clients');
    redirect(`/clients/${id}`);
  }

  const relationBrute = txt(fd, 'relation');
  const ligne = {
    ...base,
    atelier_id: atelierId,
    client_principal_id: principalId || null,
    relation: principalId ? (relationBrute in RELATIONS ? relationBrute : 'autre') : null,
  };
  const { data, error } = await supabase.from('clients').insert(ligne).select('id').single();
  if (error || !data) return { error: error?.code === '23505' ? 'Ce numéro de téléphone est déjà utilisé par un autre client.' : 'Enregistrement impossible : ' + (lisible(error?.message) ?? 'erreur inconnue') };
  revalidatePath('/clients');
  redirect(`/clients/${data.id}`);
}

async function changerArchivage(fd: FormData, archiver: boolean) {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  const id = txt(fd, 'id');
  if (!estUuid(id)) redirect('/clients');
  // Archiver un client principal archive aussi ses proches
  await supabase.from('clients')
    .update({ archive_le: archiver ? new Date().toISOString() : null })
    .or(`id.eq.${id},client_principal_id.eq.${id}`);
  revalidatePath('/clients');
  redirect(archiver ? '/clients' : `/clients/${id}`);
}

export async function archiverClient(fd: FormData) { await changerArchivage(fd, true); }
export async function restaurerClient(fd: FormData) { await changerArchivage(fd, false); }
