'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContexte } from '@/lib/session';
import { lisible } from '@/lib/permissions';
import { estUuid } from '@/lib/clients';
import { CHAMPS, MODELES, parseMesure } from '@/lib/mesures';

type FormState = { error?: string; success?: string } | null;

export async function enregistrerMesures(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, membre } = await getContexte();
  if (!membre) redirect('/onboarding');

  let p: any;
  try { p = JSON.parse(String(fd.get('payload') ?? '')); } catch { return { error: 'Les données envoyées sont invalides. Rechargez la page.' }; }

  const clientId = String(p?.client_id ?? '');
  if (!estUuid(clientId)) return { error: 'Client introuvable.' };
  if (!(p?.modele in MODELES)) return { error: 'Modèle de mesures invalide.' };

  const mesures: Record<string, number> = {};
  for (const [k, v] of Object.entries(p.mesures ?? {})) {
    if (!(k in CHAMPS) || String(v ?? '').trim() === '') continue;
    const n = parseMesure(v);
    if (n === null) return { error: `La mesure « ${CHAMPS[k]} » n’est pas valide (entre 1 et 500 cm).` };
    mesures[k] = n;
  }

  const perso: { label: string; valeur: number }[] = [];
  for (const c of (Array.isArray(p.perso) ? p.perso : []).slice(0, 30)) {
    const label = String(c?.label ?? '').trim().slice(0, 40);
    const brut = String(c?.valeur ?? '').trim();
    if (!label && !brut) continue;
    if (!label) return { error: 'Une mesure personnalisée n’a pas de nom.' };
    const n = parseMesure(brut);
    if (n === null) return { error: `La mesure « ${label} » n’est pas valide (entre 1 et 500 cm).` };
    perso.push({ label, valeur: n });
  }

  if (Object.keys(mesures).length + perso.length === 0) return { error: 'Saisissez au moins une mesure.' };

  const date = String(p.prise_le ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) return { error: 'La date de prise de mesures est invalide.' };
  if (Date.parse(date) > Date.now() + 36 * 3600 * 1000) return { error: 'La date ne peut pas être dans le futur.' };

  const { error } = await supabase.from('fiches_mesures').insert({
    atelier_id: membre.atelier.id,
    client_id: clientId,
    modele: p.modele,
    mesures,
    champs_perso: perso,
    prise_le: date,
    note: String(p.note ?? '').trim().slice(0, 500) || null,
  });
  if (error) return { error: 'Enregistrement impossible : ' + lisible(error.message) };

  revalidatePath(`/clients/${clientId}`);
  redirect(`/clients/${clientId}/mesures`);
}
