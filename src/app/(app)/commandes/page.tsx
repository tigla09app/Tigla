import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Plus, Scissors, Search, X } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { aujourdhui, dateCourte, etatDelai, TYPES_VETEMENT } from '@/lib/commandes';
import { CLOTUREES, STATUT } from '@/lib/statuts';

export const metadata: Metadata = { title: 'Commandes' };
const PAR_PAGE = 30;
const VUES = [
  { cle: 'actives', label: 'En cours' }, { cle: 'retard', label: 'En retard' }, { cle: 'pretes', label: 'Prêtes' },
  { cle: 'livrees', label: 'Livrées' }, { cle: 'annulees', label: 'Annulées' },
];

export default async function Page({ searchParams }: { searchParams: { q?: string; vue?: string; page?: string } }) {
  const { supabase, membre } = await getContexte();
  if (!membre) return null;
  const vue = VUES.some((v) => v.cle === searchParams.vue) ? searchParams.vue! : 'actives';
  const q = (searchParams.q ?? '').trim().slice(0, 60);
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);

  let req = supabase.from('commandes')
    .select('id, reference, statut, priorite, date_livraison_prevue, prix_total, client:clients(id, prenom, nom), vetements(type, libelle)', { count: 'exact' })
    .eq('atelier_id', membre.atelier.id);

  if (vue === 'actives') req = req.not('statut', 'in', `(${CLOTUREES.join(',')})`);
  if (vue === 'retard') req = req.not('statut', 'in', `(${CLOTUREES.join(',')})`).lt('date_livraison_prevue', aujourdhui());
  if (vue === 'pretes') req = req.eq('statut', 'prete');
  if (vue === 'livrees') req = req.eq('statut', 'livree');
  if (vue === 'annulees') req = req.eq('statut', 'annulee');

  if (q) {
    const mots = q.split(/\s+/).map((m) => m.replace(/[,()%*\\"]/g, '')).filter(Boolean);
    let cl = supabase.from('clients').select('id').eq('atelier_id', membre.atelier.id);
    for (const m of mots) cl = cl.or(`nom.ilike.%${m}%,prenom.ilike.%${m}%,telephone.ilike.%${m}%`);
    const { data: trouves } = await cl.limit(50);
    const ids = (trouves ?? []).map((c) => c.id);
    req = req.or(`reference.ilike.%${mots.join('')}%${ids.length ? `,client_id.in.(${ids.join(',')})` : ''}`);
  }

  req = vue === 'livrees' || vue === 'annulees' ? req.order('modifie_le', { ascending: false }) : req.order('date_livraison_prevue', { ascending: true, nullsFirst: false });
  const { data, count, error } = await req.range((page - 1) * PAR_PAGE, page * PAR_PAGE - 1);
  const commandes = (data ?? []) as any[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAR_PAGE));
  const lien = (o: { vue?: string; page?: number }) => {
    const sp = new URLSearchParams();
    const v = o.vue ?? vue; if (v !== 'actives') sp.set('vue', v);
    if (q) sp.set('q', q);
    if (o.page && o.page > 1) sp.set('page', String(o.page));
    const s = sp.toString(); return `/commandes${s ? '?' + s : ''}`;
  };

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Commandes</h1>
          <p className="mt-2 max-w-2xl text-muted">Du plus urgent au plus lointain : suivez chaque vêtement jusqu’à la livraison.</p>
        </div>
        <Link href="/commandes/nouvelle" className="btn btn-primary"><Plus size={18} />Nouvelle commande</Link>
      </div>

      <div className="mb-5 space-y-3">
        <form action="/commandes" method="get" role="search" className="relative">
          {vue !== 'actives' && <input type="hidden" name="vue" value={vue} />}
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} className="input pl-11 pr-11" placeholder="Rechercher par référence ou nom du client" aria-label="Rechercher une commande" />
          {q && <Link href={lien({ page: 1 }).replace(/[?&]q=[^&]*/, '')} aria-label="Effacer" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface2"><X size={16} /></Link>}
        </form>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {VUES.map((v) => (
            <Link key={v.cle} href={lien({ vue: v.cle })} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${vue === v.cle ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted hover:text-ink'}`}>{v.label}</Link>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger les commandes. Vérifiez que la migration 007 a bien été exécutée sur Supabase.</p>}

      {commandes.length === 0 && !error ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Scissors size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">{q ? 'Aucune commande trouvée' : vue === 'actives' ? 'Aucune commande en cours' : 'Rien à afficher ici'}</h2>
          <p className="mt-2 max-w-sm text-muted">{q ? 'Essayez une autre référence ou un autre nom.' : 'Créez une commande pour suivre un vêtement de la prise de mesures jusqu’à la livraison.'}</p>
          {!q && vue === 'actives' && <Link href="/commandes/nouvelle" className="btn btn-primary mt-6"><Plus size={18} />Créer une commande</Link>}
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{count ?? 0} commande{(count ?? 0) > 1 ? 's' : ''}</p>
          <ul className="card divide-y divide-line overflow-hidden">
            {commandes.map((c) => {
              const delai = etatDelai(c.date_livraison_prevue, c.statut);
              const vets = (c.vetements ?? []) as { type: string; libelle: string | null }[];
              const resume = vets.slice(0, 2).map((v) => v.libelle || TYPES_VETEMENT[v.type]).join(', ') + (vets.length > 2 ? ` +${vets.length - 2}` : '');
              return (
                <li key={c.id}>
                  <Link href={`/commandes/${c.id}`} className="flex items-center gap-3 px-4 py-4 transition hover:bg-surface2 sm:gap-4 sm:px-5">
                    <span className={`h-10 w-1 shrink-0 rounded-full ${c.priorite === 'urgente' ? 'bg-danger' : c.priorite === 'haute' ? 'bg-warn' : 'bg-line'}`} aria-label={`Priorité ${c.priorite}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-display font-bold">{c.reference}</span>
                        <span className="truncate font-medium">{c.client?.prenom} {c.client?.nom}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-muted">{resume || 'Aucun vêtement'}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`badge ${STATUT[c.statut]?.classes}`}>{STATUT[c.statut]?.court}</span>
                        {delai && <span className={`badge ${delai.classes}`}>{delai.label}</span>}
                      </span>
                    </span>
                    <span className="hidden text-right text-sm sm:block"><span className="block font-semibold">{dateCourte(c.date_livraison_prevue)}</span><span className="text-muted">livraison</span></span>
                    <ChevronRight size={18} className="shrink-0 text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
              {page > 1 ? <Link href={lien({ page: page - 1 })} className="btn btn-secondary">Précédent</Link> : <span />}
              <span className="text-muted">Page {page} sur {pages}</span>
              {page < pages ? <Link href={lien({ page: page + 1 })} className="btn btn-secondary">Suivant</Link> : <span />}
            </nav>
          )}
        </>
      )}
    </>
  );
}
