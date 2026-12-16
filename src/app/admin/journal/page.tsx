import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdmin, ACTIONS_AUDIT } from '@/lib/admin';

export const metadata: Metadata = { title: 'Journal' };
const PAR_PAGE = 50;

export default async function Page({ searchParams }: { searchParams: { page?: string } }) {
  const { supabase, estSuper } = await getAdmin();
  if (!estSuper) return <><h1 className="text-3xl font-bold">Journal</h1><p className="card mt-6 p-6 text-muted">Le journal d’audit est réservé aux administrateurs.</p></>;
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const { data, error } = await supabase.rpc('admin_journal', { p_limite: PAR_PAGE, p_decalage: (page - 1) * PAR_PAGE });
  const lignes: any[] = (data as any[]) ?? [];
  const pages = Math.max(1, Math.ceil(Number(lignes[0]?.total ?? 0) / PAR_PAGE));
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Journal d’audit</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Toutes les actions sensibles réalisées dans l’administration : qui, quoi et quand. Ces lignes ne peuvent être ni modifiées ni supprimées.</p>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      {lignes.length === 0 && !error ? <div className="card px-6 py-14 text-center text-muted">Aucune action enregistrée.</div> : (
        <ul className="card divide-y divide-line overflow-hidden">
          {lignes.map((j) => {
            const d = j.detail ?? {};
            const resume = [d.motif && `Motif : ${d.motif}`, d.formule && `Formule : ${d.formule}`, d.jours && `${d.jours} jours`, d.email && d.email, d.code && `Formule ${d.code}`, d.titre && d.titre].filter(Boolean).join(' · ');
            return (
              <li key={j.id} className="px-5 py-3.5">
                <p className="font-semibold">{ACTIONS_AUDIT[j.action] ?? j.action}</p>
                {resume && <p className="text-sm text-muted">{resume}</p>}
                <p className="mt-0.5 text-xs text-muted">{new Date(j.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {j.acteur_email}{j.cible_type === 'atelier' && j.cible_id ? <> · <Link href={`/admin/ateliers/${j.cible_id}`} className="font-medium text-gold hover:underline">Voir l’atelier</Link></> : null}</p>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 && <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">{page > 1 ? <Link href={`/admin/journal?page=${page - 1}`} className="btn btn-secondary">Précédent</Link> : <span />}<span className="text-muted">Page {page} sur {pages}</span>{page < pages ? <Link href={`/admin/journal?page=${page + 1}`} className="btn btn-secondary">Suivant</Link> : <span />}</nav>}
    </>
  );
}
