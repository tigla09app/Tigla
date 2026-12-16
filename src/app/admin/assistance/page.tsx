import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdmin } from '@/lib/admin';
import { actionRepondre } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Assistance' };
const VUES = [{ k: 'ouverte', l: 'Ouvertes' }, { k: 'en_cours', l: 'En cours' }, { k: 'resolue', l: 'Résolues' }, { k: '', l: 'Toutes' }];

export default async function Page({ searchParams }: { searchParams: { vue?: string } }) {
  const { supabase } = await getAdmin();
  const vue = searchParams.vue === undefined ? 'ouverte' : searchParams.vue;
  const { data, error } = await supabase.rpc('admin_assistance', { p_statut: vue || null });
  const lignes: any[] = (data as any[]) ?? [];
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Assistance</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Les demandes d’aide et signalements envoyés par les utilisateurs. Votre réponse leur est adressée dans l’application, avec une alerte.</p>
      <div className="mb-5 flex flex-wrap gap-2">{VUES.map((v) => <Link key={v.k} href={v.k === 'ouverte' ? '/admin/assistance' : `/admin/assistance?vue=${v.k}`} className={`rounded-full border px-4 py-2 text-sm font-semibold ${vue === v.k ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted'}`}>{v.l}</Link>)}</div>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      {lignes.length === 0 && !error ? <div className="card px-6 py-14 text-center text-muted">Aucune demande dans cette catégorie.</div> : (
        <ul className="space-y-4">
          {lignes.map((t) => (
            <li key={t.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2"><span className="font-display text-lg font-bold">{t.sujet}</span><span className={`badge ${t.statut === 'resolue' ? 'bg-success/15 text-success' : t.statut === 'en_cours' ? 'bg-gold-bright/20 text-gold' : 'bg-warn/15 text-warn'}`}>{t.statut === 'resolue' ? 'Résolue' : t.statut === 'en_cours' ? 'En cours' : 'Ouverte'}</span></div>
              <p className="mt-1 text-sm text-muted"><Link href={`/admin/ateliers/${t.atelier_id}`} className="font-medium hover:underline">{t.atelier_nom}</Link> · {t.auteur_nom || 'Utilisateur'} ({t.auteur_email}) · {new Date(t.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              <p className="mt-3 whitespace-pre-line rounded-xl bg-surface2 p-3.5 text-[15px]">{t.message}</p>
              <ActionForm action={actionRepondre} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={t.id} />
                <textarea name="reponse" rows={3} defaultValue={t.reponse ?? ''} maxLength={2000} className="input" placeholder="Votre réponse à l’utilisateur…" aria-label="Réponse" />
                <div className="flex flex-wrap items-center gap-3"><select name="statut" defaultValue={t.statut === 'ouverte' ? 'resolue' : t.statut} className="input w-auto" aria-label="Statut"><option value="en_cours">En cours</option><option value="resolue">Résolue</option><option value="ouverte">Ouverte</option></select><SubmitButton className="btn btn-primary">Enregistrer la réponse</SubmitButton></div>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
