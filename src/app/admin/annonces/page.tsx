import type { Metadata } from 'next';
import { getAdmin } from '@/lib/admin';
import { dateLongue } from '@/lib/commandes';
import { actionAnnonceBasculer, actionAnnonceCreer, actionAnnonceSupprimer } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Annonces' };
const TYPES: Record<string, string> = { info: 'Information', maintenance: 'Maintenance', nouveaute: 'Nouveauté' };

export default async function Page() {
  const { supabase, estSuper } = await getAdmin();
  const { data, error } = await supabase.rpc('admin_annonces');
  const annonces: any[] = (data as any[]) ?? [];
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Annonces</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Les annonces actives s’affichent en haut de l’espace de tous les utilisateurs : maintenance prévue, nouveautés, interruptions de service.</p>
      {estSuper && (
        <section className="card mb-8 p-6">
          <h2 className="text-xl font-bold">Publier une annonce</h2>
          <ActionForm action={actionAnnonceCreer} reinitialiser className="mt-4 space-y-4" confirmation={{ titre: 'Publier cette annonce ?', message: 'Elle sera visible immédiatement par tous les utilisateurs de la plateforme.', confirmer: 'Publier', ton: 'normal' }}>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]"><div><label className="label" htmlFor="titre">Titre</label><input id="titre" name="titre" required minLength={3} maxLength={80} className="input" placeholder="Maintenance prévue samedi" /></div><div><label className="label" htmlFor="type">Type</label><select id="type" name="type" className="input">{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>
            <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" required minLength={5} maxLength={400} rows={3} className="input" placeholder="La plateforme sera indisponible de 22 h à 23 h." /></div>
            <div className="max-w-xs"><label className="label" htmlFor="fin">Affichée jusqu’au (facultatif)</label><input id="fin" name="fin" type="datetime-local" className="input" /></div>
            <SubmitButton className="btn btn-primary">Publier l’annonce</SubmitButton>
          </ActionForm>
        </section>
      )}
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      {annonces.length === 0 ? <div className="card px-6 py-12 text-center text-muted">Aucune annonce.</div> : (
        <ul className="space-y-3">
          {annonces.map((a) => (
            <li key={a.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2"><span className="font-display text-lg font-bold">{a.titre}</span><span className="badge bg-surface2 text-muted">{TYPES[a.type]}</span><span className={`badge ${a.actif ? 'bg-success/15 text-success' : 'bg-surface2 text-muted'}`}>{a.actif ? 'Active' : 'Désactivée'}</span></div>
              <p className="mt-2 text-[15px] text-muted">{a.message}</p>
              <p className="mt-1 text-xs text-muted">Publiée le {dateLongue(a.cree_le.slice(0, 10))}{a.fin ? ` · jusqu’au ${dateLongue(a.fin.slice(0, 10))}` : ''}</p>
              {estSuper && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionForm action={actionAnnonceBasculer}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="actif" value={a.actif ? '0' : '1'} /><SubmitButton className="btn btn-secondary py-2">{a.actif ? 'Désactiver' : 'Réactiver'}</SubmitButton></ActionForm>
                  <ActionForm action={actionAnnonceSupprimer} confirmation={{ titre: 'Supprimer cette annonce ?', message: 'Elle disparaît définitivement.', confirmer: 'Supprimer' }}><input type="hidden" name="id" value={a.id} /><SubmitButton className="btn btn-ghost py-2 text-danger">Supprimer</SubmitButton></ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
