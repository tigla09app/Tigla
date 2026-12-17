import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Plus, Search, Users, X } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { CATEGORIES, initiales } from '@/lib/clients';

export const metadata: Metadata = { title: 'Clients' };

const PAR_PAGE = 30;

export default async function Page({ searchParams }: { searchParams: { q?: string; vue?: string; page?: string } }) {
  const { supabase, membre, permissions } = await getContexte();
  if (!membre) return null;

  const q = (searchParams.q ?? '').trim().slice(0, 60);
  const archives = searchParams.vue === 'archives';
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);

  let req = supabase.from('clients')
    .select('id, nom, prenom, telephone, adresse, categorie, relation, client_principal_id, archive_le', { count: 'exact' })
    .eq('atelier_id', membre.atelier.id);
  req = archives ? req.not('archive_le', 'is', null) : req.is('archive_le', null);

  if (q) {
    // Chaque mot doit se retrouver dans le nom, le prénom ou le téléphone
    for (const mot of q.split(/\s+/).map((m) => m.replace(/[,()%*\\"]/g, '')).filter(Boolean)) {
      req = req.or(`nom.ilike.%${mot}%,prenom.ilike.%${mot}%,telephone.ilike.%${mot}%`);
    }
  } else {
    req = req.is('client_principal_id', null); // sans recherche : uniquement les clients principaux
  }

  const { data, count, error } = await req.order('nom').order('prenom').range((page - 1) * PAR_PAGE, page * PAR_PAGE - 1);
  const clients = data ?? [];

  // Nombre de proches par client principal, et nom du principal pour les proches
  const idsPrincipaux = clients.filter((c) => !c.client_principal_id).map((c) => c.id);
  const idsParents = Array.from(new Set(clients.filter((c) => c.client_principal_id).map((c) => c.client_principal_id as string)));
  const [proches, parents] = await Promise.all([
    idsPrincipaux.length ? supabase.from('clients').select('client_principal_id').in('client_principal_id', idsPrincipaux).is('archive_le', null) : Promise.resolve({ data: [] as any[] }),
    idsParents.length ? supabase.from('clients').select('id, nom, prenom').in('id', idsParents) : Promise.resolve({ data: [] as any[] }),
  ]);
  const nbProches: Record<string, number> = {};
  (proches.data ?? []).forEach((p: any) => { nbProches[p.client_principal_id] = (nbProches[p.client_principal_id] ?? 0) + 1; });
  const nomParent: Record<string, string> = {};
  (parents.data ?? []).forEach((p: any) => { nomParent[p.id] = `${p.prenom} ${p.nom}`; });

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set('q', q);
    if (archives) sp.set('vue', 'archives');
    if (p > 1) sp.set('page', String(p));
    const s = sp.toString();
    return `/clients${s ? '?' + s : ''}`;
  };

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Clients</h1>
          <p className="mt-2 max-w-2xl text-muted">Votre fichier clients, avec les proches rattachés à chaque famille.</p>
        </div>
        {permissions.clients_ecriture && <Link href="/clients/nouveau" className="btn btn-primary"><Plus size={18} />Nouveau client</Link>}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form action="/clients" method="get" role="search" className="relative flex-1">
          {archives && <input type="hidden" name="vue" value="archives" />}
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} className="input pl-11 pr-11" placeholder="Rechercher par nom, prénom ou téléphone" aria-label="Rechercher un client" />
          {q && <Link href={lien(1).split('?')[0] + (archives ? '?vue=archives' : '')} aria-label="Effacer la recherche" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface2"><X size={16} /></Link>}
        </form>
        <div className="flex rounded-xl border border-line bg-surface p-1 text-sm font-semibold">
          <Link href={q ? `/clients?q=${encodeURIComponent(q)}` : '/clients'} className={`rounded-lg px-4 py-2 ${!archives ? 'bg-night text-white' : 'text-muted'}`}>Actifs</Link>
          <Link href={q ? `/clients?vue=archives&q=${encodeURIComponent(q)}` : '/clients?vue=archives'} className={`rounded-lg px-4 py-2 ${archives ? 'bg-night text-white' : 'text-muted'}`}>Archivés</Link>
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger les clients. Vérifiez que la migration 003 a bien été exécutée sur Supabase.</p>}

      {clients.length === 0 && !error ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Users size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">{q ? 'Aucun client trouvé' : archives ? 'Aucun client archivé' : 'Votre fichier clients est vide'}</h2>
          <p className="mt-2 max-w-sm text-muted">{q ? 'Essayez avec un autre nom ou un autre numéro.' : archives ? 'Les clients que vous archivez apparaissent ici, avec tout leur historique.' : 'Ajoutez votre premier client pour commencer à enregistrer ses mesures et ses commandes.'}</p>
          {!q && !archives && permissions.clients_ecriture && <Link href="/clients/nouveau" className="btn btn-primary mt-6"><Plus size={18} />Ajouter un client</Link>}
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{total} {archives ? 'archivé' : 'client'}{total > 1 ? 's' : ''}{q ? ` pour « ${q} »` : ''}</p>
          <ul className="card divide-y divide-line overflow-hidden">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/clients/${c.id}`} className="flex items-center gap-4 px-4 py-3.5 transition hover:bg-surface2 sm:px-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-soft font-display text-sm font-bold text-indigo">{initiales(c.prenom, c.nom)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate font-semibold">{c.prenom} {c.nom}</span>
                      {c.client_principal_id && <span className="badge bg-gold-bright/20 text-gold">Proche de {nomParent[c.client_principal_id] ?? '…'}</span>}
                      {!c.client_principal_id && nbProches[c.id] > 0 && <span className="badge bg-surface2 text-muted">{nbProches[c.id]} proche{nbProches[c.id] > 1 ? 's' : ''}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-muted">{c.telephone ?? 'Sans téléphone'}{c.adresse ? ` · ${c.adresse}` : ''}</span>
                  </span>
                  <span className="hidden text-sm text-muted sm:block">{CATEGORIES[c.categorie]}</span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
              {page > 1 ? <Link href={lien(page - 1)} className="btn btn-secondary">Précédent</Link> : <span />}
              <span className="text-muted">Page {page} sur {pages}</span>
              {page < pages ? <Link href={lien(page + 1)} className="btn btn-secondary">Suivant</Link> : <span />}
            </nav>
          )}
        </>
      )}
    </>
  );
}
