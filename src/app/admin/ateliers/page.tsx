import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Search } from 'lucide-react';
import { getAdmin } from '@/lib/admin';
import { dateCourte } from '@/lib/commandes';
import { STATUTS_ABO } from '@/lib/abonnement';

export const metadata: Metadata = { title: 'Ateliers' };
const FORMULES: Record<string, string> = { decouverte: 'Découverte', professionnelle: 'Professionnelle', atelier: 'Atelier' };
const PAR_PAGE = 25;

export default async function Page({ searchParams }: { searchParams: { q?: string; formule?: string; statut?: string; page?: string } }) {
  const { supabase } = await getAdmin();
  const q = (searchParams.q ?? '').trim().slice(0, 60), formule = searchParams.formule ?? '', statut = searchParams.statut ?? '';
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const { data, error } = await supabase.rpc('admin_ateliers', { p_q: q || null, p_formule: formule || null, p_statut: statut || null, p_limite: PAR_PAGE, p_decalage: (page - 1) * PAR_PAGE });
  const lignes: any[] = (data as any[]) ?? [];
  const total = Number(lignes[0]?.total ?? 0), pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (p: number) => { const sp = new URLSearchParams(); if (q) sp.set('q', q); if (formule) sp.set('formule', formule); if (statut) sp.set('statut', statut); if (p > 1) sp.set('page', String(p)); const s = sp.toString(); return `/admin/ateliers${s ? '?' + s : ''}`; };

  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Ateliers</h1>
      <p className="mb-6 mt-2 text-muted">{total} atelier{total > 1 ? 's' : ''} inscrit{total > 1 ? 's' : ''}. Vous voyez les informations de gestion, jamais les clients, mesures, commandes ou paiements d’un atelier.</p>

      <form action="/admin/ateliers" method="get" role="search" className="mb-5 grid gap-3 sm:grid-cols-[1fr_11rem_10rem_auto]">
        <div className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input name="q" defaultValue={q} className="input pl-11" placeholder="Atelier, ville, responsable ou email" aria-label="Rechercher" /></div>
        <select name="formule" defaultValue={formule} className="input" aria-label="Formule"><option value="">Toutes les formules</option>{Object.entries(FORMULES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select name="statut" defaultValue={statut} className="input" aria-label="Statut"><option value="">Tous les statuts</option><option value="actif">Actifs</option><option value="suspendu">Suspendus</option></select>
        <button className="btn btn-night">Filtrer</button>
      </form>

      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      {lignes.length === 0 && !error ? <div className="card px-6 py-14 text-center text-muted">Aucun atelier ne correspond à votre recherche.</div> : (
        <ul className="card divide-y divide-line overflow-hidden">
          {lignes.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/ateliers/${a.id}`} className="flex items-center gap-4 px-4 py-4 hover:bg-surface2 sm:px-5">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2"><span className="truncate font-semibold">{a.nom}</span>{a.statut === 'suspendu' && <span className="badge bg-danger/15 text-danger">Suspendu</span>}<span className="badge bg-gold-bright/20 text-gold">{FORMULES[a.formule] ?? '—'}</span>{a.statut_abo && <span className="badge bg-surface2 text-muted">{STATUTS_ABO[a.statut_abo]}{a.fin ? ` · ${dateCourte(a.fin)}` : ''}</span>}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted">{a.proprietaire_nom || 'Responsable inconnu'} · {a.proprietaire_email}{a.ville ? ` · ${a.ville}` : ''}</span>
                  <span className="mt-1 block text-xs text-muted">{a.nb_clients} client{a.nb_clients > 1 ? 's' : ''} · {a.nb_commandes} commande{a.nb_commandes > 1 ? 's' : ''} · {a.nb_membres} utilisateur{a.nb_membres > 1 ? 's' : ''} · inscrit le {dateCourte(a.cree_le.slice(0, 10))}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">{page > 1 ? <Link href={lien(page - 1)} className="btn btn-secondary">Précédent</Link> : <span />}<span className="text-muted">Page {page} sur {pages}</span>{page < pages ? <Link href={lien(page + 1)} className="btn btn-secondary">Suivant</Link> : <span />}</nav>}
    </>
  );
}
