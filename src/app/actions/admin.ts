'use server';
import { revalidatePath } from 'next/cache';
import { getAdmin } from '@/lib/admin';
import { estUuid } from '@/lib/clients';

type FormState = { error?: string; success?: string } | null;
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

/** Nombre entier positif ou nul ; champ vide = null ; valeur invalide = undefined. */
function entier(fd: FormData, k: string): number | null | undefined {
  const v = txt(fd, k).replace(/[\s\u00a0\u202f]/g, '');
  if (v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

async function appel(rpc: string, args: Record<string, unknown>, succes: string, chemins: string[]): Promise<FormState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc(rpc, args);
  if (error) return { error: error.message.includes('does not exist') ? 'Exécutez la migration 013 sur Supabase.' : error.message };
  for (const c of chemins) revalidatePath(c);
  return { success: succes };
}

export async function actionSuspendre(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Atelier introuvable.' };
  const suspendre = txt(fd, 'suspendre') === '1';
  return appel('admin_suspendre', { p_id: id, p_suspendre: suspendre, p_motif: txt(fd, 'motif') || null }, suspendre ? 'Atelier suspendu.' : 'Atelier réactivé.', [`/admin/ateliers/${id}`, '/admin/ateliers', '/admin']);
}

export async function actionAccorder(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Atelier introuvable.' };
  return appel('admin_accorder_formule', { p_atelier: id, p_formule: txt(fd, 'formule'), p_jours: Number(txt(fd, 'jours')) || null, p_essai: fd.get('essai') === 'on', p_motif: txt(fd, 'motif') || null }, 'Formule appliquée.', [`/admin/ateliers/${id}`, '/admin/ateliers']);
}

export async function actionProlonger(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Atelier introuvable.' };
  return appel('admin_prolonger', { p_atelier: id, p_jours: Number(txt(fd, 'jours')) || null, p_motif: txt(fd, 'motif') || null }, 'Abonnement prolongé.', [`/admin/ateliers/${id}`, '/admin/ateliers']);
}

export async function actionConfirmerPaiement(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Demande introuvable.' };
  return appel('admin_confirmer_paiement', { p_id: id, p_mode: txt(fd, 'mode') || null, p_reference: txt(fd, 'reference') || null }, 'Paiement confirmé : la formule est activée.', ['/admin/abonnements', '/admin']);
}

export async function actionRefuserPaiement(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Demande introuvable.' };
  return appel('admin_refuser_paiement', { p_id: id, p_motif: txt(fd, 'motif') || null }, 'Demande refusée.', ['/admin/abonnements', '/admin']);
}

export async function actionFormule(_: FormState, fd: FormData): Promise<FormState> {
  const champs = ['prix_mensuel', 'prix_trimestriel', 'prix_annuel', 'max_clients', 'max_commandes_mois', 'max_photos', 'max_utilisateurs'] as const;
  const v: Record<string, number | null> = {};
  for (const c of champs) { const n = entier(fd, c); if (n === undefined) return { error: 'Les montants et limites doivent être des nombres entiers positifs (ou vides).' }; v[c] = n; }
  return appel('admin_formule_modifier', {
    p_code: txt(fd, 'code'), p_prix_mensuel: v.prix_mensuel, p_prix_trimestriel: v.prix_trimestriel, p_prix_annuel: v.prix_annuel,
    p_max_clients: v.max_clients, p_max_commandes_mois: v.max_commandes_mois, p_max_photos: v.max_photos, p_max_utilisateurs: v.max_utilisateurs,
    p_fonctionnalites: { calendrier: fd.get('calendrier') === 'on', paiements: fd.get('paiements') === 'on', notifications: fd.get('notifications') === 'on' },
    p_actif: fd.get('actif') === 'on',
  }, 'Formule enregistrée.', ['/admin/formules', '/abonnement']);
}

export async function actionAnnonceCreer(_: FormState, fd: FormData): Promise<FormState> {
  const fin = txt(fd, 'fin');
  return appel('admin_annonce_creer', { p_titre: txt(fd, 'titre'), p_message: txt(fd, 'message'), p_type: txt(fd, 'type') || 'info', p_fin: fin ? new Date(fin).toISOString() : null }, 'Annonce publiée.', ['/admin/annonces', '/tableau-de-bord']);
}
export async function actionAnnonceBasculer(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Annonce introuvable.' };
  return appel('admin_annonce_basculer', { p_id: id, p_actif: txt(fd, 'actif') === '1' }, 'Annonce mise à jour.', ['/admin/annonces']);
}
export async function actionAnnonceSupprimer(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Annonce introuvable.' };
  return appel('admin_annonce_supprimer', { p_id: id }, 'Annonce supprimée.', ['/admin/annonces']);
}

export async function actionRepondre(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Demande introuvable.' };
  return appel('admin_assistance_repondre', { p_id: id, p_reponse: txt(fd, 'reponse'), p_statut: txt(fd, 'statut') || 'resolue' }, 'Réponse enregistrée.', ['/admin/assistance', '/admin']);
}

export async function actionReglages(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await getAdmin();
  for (const cle of ['contact_nom', 'contact_telephone', 'contact_whatsapp', 'contact_email']) {
    const { error } = await supabase.rpc('admin_parametre_definir', { p_cle: cle, p_valeur: txt(fd, cle) });
    if (error) return { error: error.message };
  }
  revalidatePath('/admin/reglages'); revalidatePath('/aide');
  return { success: 'Coordonnées du service client enregistrées.' };
}

export async function actionEquipeAjouter(_: FormState, fd: FormData): Promise<FormState> {
  return appel('admin_equipe_ajouter', { p_email: txt(fd, 'email'), p_role: txt(fd, 'role') || 'support' }, 'Accès administrateur accordé.', ['/admin/equipe']);
}
export async function actionEquipeRetirer(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'user'); if (!estUuid(id)) return { error: 'Compte introuvable.' };
  return appel('admin_equipe_retirer', { p_user: id }, 'Accès retiré.', ['/admin/equipe']);
}

export async function actionMessageTraite(_: FormState, fd: FormData): Promise<FormState> {
  const id = txt(fd, 'id'); if (!estUuid(id)) return { error: 'Message introuvable.' };
  return appel('admin_message_traiter', { p_id: id, p_traite: txt(fd, 'traite') === '1' }, 'Message mis à jour.', ['/admin/messages']);
}
