import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdmin } from '@/lib/admin';
import { actionMessageTraite } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Messages' };
const PAR_PAGE = 50;

export default async function Page({ searchParams }: { searchParams: { page?: string } }) {
  const { supabase } = await getAdmin();
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const { data, error } = await supabase.rpc('admin_messages_contact', { p_limite: PAR_PAGE, p_decalage: (page - 1) * PAR_PAGE });
  const lignes: any[] = (data as any[]) ?? [];
  const pages = Math.max(1, Math.ceil(Number(lignes[0]?.total ?? 0) / PAR_PAGE));
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Messages de contact</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Les messages envoyés depuis la page publique « Contact ». Ils sont aussi transmis par email à l’adresse de contact ; cette liste en garde une copie. Répondez directement à l’adresse de l’expéditeur.</p>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message.includes('does not exist') ? 'Exécutez la migration 016 sur Supabase.' : error.message}</p>}
      {lignes.length === 0 && !error ? <div className="card px-6 py-14 text-center text-muted">Aucun message pour le moment.</div> : (
        <ul className="space-y-4">
          {lignes.map((m) => (
            <li key={m.id} className={`card p-5 ${m.traite ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-center gap-2"><span className="font-display text-lg font-bold">{m.nom}</span><span className="badge bg-surface2 text-muted">{m.sujet}</span>{!m.traite && <span className="badge bg-warn/15 text-warn">À traiter</span>}</div>
              <p className="mt-1 text-sm text-muted"><a href={`mailto:${m.email}?subject=${encodeURIComponent('Re : ' + m.sujet)}`} className="font-medium text-gold hover:underline">{m.email}</a> · {new Date(m.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              <p className="mt-3 whitespace-pre-line rounded-xl bg-surface2 p-3.5 text-[15px]">{m.message}</p>
              <ActionForm action={actionMessageTraite} className="mt-3"><input type="hidden" name="id" value={m.id} /><input type="hidden" name="traite" value={m.traite ? '0' : '1'} /><SubmitButton className="btn btn-secondary py-2">{m.traite ? 'Rouvrir' : 'Marquer comme traité'}</SubmitButton></ActionForm>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">{page > 1 ? <Link href={`/admin/messages?page=${page - 1}`} className="btn btn-secondary">Précédent</Link> : <span />}<span className="text-muted">Page {page} sur {pages}</span>{page < pages ? <Link href={`/admin/messages?page=${page + 1}`} className="btn btn-secondary">Suivant</Link> : <span />}</nav>}
    </>
  );
}
