import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Plus, Scissors, Search, SlidersHorizontal, X } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { aujourdhui, dateCourte, etatDelai, fmtFcfa, PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { CLOTUREES, STATUT, STATUTS_COMMANDE } from '@/lib/statuts';

export const metadata: Metadata = { title: 'Commandes' };
const PAR_PAGE = 30;
const VUES = [
  { cle: 'actives', label: 'En cours' }, { cle: 'retard', label: 'En retard' }, { cle: 'pretes', label: 'Prêtes' },
  { cle: 'livrees', label: 'Livrées' }, { cle: 'annulees', label: 'Annulées' }, { cle: 'archivees', label: 'Archivées' },
];
type Params = { q?: string; vue?: string; page?: string; statut?: string; priorite?: string; paiement?: string; du?: string; au?: string };
const dateOk = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '');
const motRef = (m: string) => { const t = m.match(/^tg-?(\d+)$/i); return t ? 'TG-' + t[1].padStart(4, '0') : m; };

export default async function Page({ searchParams }: { searchParams: Params }) {
  const { supabase, membre, permissions } = await getContexte();
  if (!membre) return null;
  const vue = VUES.some((v) => v.cle === searchParams.vue) ? searchParams.vue! : 'actives';
  const q = (searchParams.q ?? '').trim().slice(0, 60);
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);
  const statut = STATUTS_COMMANDE.some((s) => s.cle === searchParams.statut) ? searchParams.statut! : '';
  const priorite = searchParams.priorite && searchParams.priorite in PRIORITES ? searchParams.priorite : '';
  const paiement = searchParams.paiement === 'dues' || searchParams.paiement === 'soldees' ? searchParams.paiement : '';
  const du = dateOk(searchParams.du), au = dateOk(searchParams.au);
  const nbFiltres = [statut, priorite, paiement, du, au].filter(Boolean).length;

  let req = supabase.from('v_commandes_finance')
    .select('commande_id, reference, statut, priorite, date_livraison_prevue, prix_total, total_paye, solde, prenom, nom', { count: 'exact' })
    .eq('atelier_id', membre.atelier.id);
  req = vue === 'archivees' ? req.not('archive_le', 'is', null) : req.is('archive_le', null);

  if (statut) req = req.eq('statut', statut);
  else if (vue === 'actives') req = req.not('statut', 'in', `(${CLOTUREES.join(',')})`);
  else if (vue === 'retard') req = req.not('statut', 'in', `(${CLOTUREES.join(',')})`).lt('date_livraison_prevue', aujourdhui());
  else if (vue === 'pretes') req = req.eq('statut', 'prete');
  else if (vue === 'livrees') req = req.eq('statut', 'livree');
  else if (vue === 'annulees') req = req.eq('statut', 'annulee');

  if (priorite) req = req.eq('priorite', priorite);
  if (paiement === 'dues') req = req.gt('solde', 0).neq('statut', 'annulee');
  if (paiement === 'soldees') req = req.lte('solde', 0).gt('prix_total', 0);
  if (du) req = req.gte('date_livraison_prevue', du);
  if (au) req = req.lte('date_livraison_prevue', au);
  if (q) for (const m of q.split(/\s+/).map((x) => x.replace(/[,()%*\\"]/g, '')).filter(Boolean)) req = req.or(`reference.ilike.%${motRef(m)}%,prenom.ilike.%${m}%,nom.ilike.%${m}%,telephone.ilike.%${m}%`);

  req = ['livrees', 'annulees', 'archivees'].includes(vue) && !statut ? req.order('modifie_le', { ascending: false }) : req.order('date_livraison_prevue', { ascending: true, nullsFirst: false });
  const { data, count, error } = await req.range((page - 1) * PAR_PAGE, page * PAR_PAGE - 1);
  const commandes = (data ?? []) as any[];

  const vetsParCommande: Record<string, { type: string; libelle: string | null }[]> = {};
  if (commandes.length) {
    const { data: vets } = await supabase.from('vetements').select('commande_id, type, libelle').in('commande_id', commandes.map((c) => c.commande_id));
    (vets ?? []).forEach((v: any) => { (vetsParCommande[v.commande_id] ??= []).push(v); });
  }

  const pages = Math.max(1, Math.ceil((count ?? 0) / PAR_PAGE));
  const lien = (o: Partial<Params> & { page?: number }) => {
    const p: Record<string, string> = { q, vue: vue === 'actives' ? '' : vue, statut, priorite, paiement, du, au, ...(o as any) };
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (v) sp.set(k, String(v));
    if (o.page && o.page > 1) sp.set('page', String(o.page)); else sp.delete('page');
    const s = sp.toString(); return `/commandes${s ? '?' + s : ''}`;
  };

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Commandes</h1>
          <p className="mt-2 max-w-2xl text-muted">Du plus urgent au plus lointain : suivez chaque vêtement jusqu’à la livraison.</p>
        </div>
        {permissions.commandes_ecriture && <Link href="/commandes/nouvelle" className="btn btn-primary"><Plus size={18} />Nouvelle commande</Link>}
      </div>

      <div className="mb-5 space-y-3">
        <form action="/commandes" method="get" role="search" className="relative">
          {vue !== 'actives' && <input type="hidden" name="vue" value={vue} />}
          {statut && <input type="hidden" name="statut" value={statut} />}{priorite && <input type="hidden" name="priorite" value={priorite} />}{paiement && <input type="hidden" name="paiement" value={paiement} />}{du && <input type="hidden" name="du" value={du} />}{au && <input type="hidden" name="au" value={au} />}
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} className="input pl-11 pr-11" placeholder="Référence, nom ou téléphone du client" aria-label="Rechercher une commande" />
          {q && <Link href={lien({ q: '' })} aria-label="Effacer la recherche" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface2"><X size={16} /></Link>}
        </form>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {VUES.map((v) => <Link key={v.cle} href={lien({ vue: v.cle === 'actives' ? '' : v.cle, statut: '' })} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${vue === v.cle && !statut ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted hover:text-ink'}`}>{v.label}</Link>)}
        </div>

        <details open={nbFiltres > 0} className="card group">
          <summary className="flex cursor-pointer list-none items-center gap-2.5 p-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal size={17} className="text-gold" />Filtres avancés{nbFiltres > 0 && <span className="badge bg-gold-bright/20 text-gold">{nbFiltres} actif{nbFiltres > 1 ? 's' : ''}</span>}
          </summary>
          <form action="/commandes" method="get" className="grid gap-4 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-3">
            {q && <input type="hidden" name="q" value={q} />}{vue !== 'actives' && <input type="hidden" name="vue" value={vue} />}
            <div><label className="label" htmlFor="f-statut">Statut</label><select id="f-statut" name="statut" defaultValue={statut} className="input"><option value="">Tous les statuts</option>{STATUTS_COMMANDE.map((s) => <option key={s.cle} value={s.cle}>{s.label}</option>)}</select></div>
            <div><label className="label" htmlFor="f-prio">Priorité</label><select id="f-prio" name="priorite" defaultValue={priorite} className="input"><option value="">Toutes</option>{Object.entries(PRIORITES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label className="label" htmlFor="f-pai">État du paiement</label><select id="f-pai" name="paiement" defaultValue={paiement} className="input"><option value="">Tous</option><option value="dues">Solde à encaisser</option><option value="soldees">Entièrement réglées</option></select></div>
            <div><label className="label" htmlFor="f-du">Livraison à partir du</label><input id="f-du" type="date" name="du" defaultValue={du} className="input" /></div>
            <div><label className="label" htmlFor="f-au">Livraison jusqu’au</label><input id="f-au" type="date" name="au" defaultValue={au} className="input" /></div>
            <div className="flex items-end gap-2"><button className="btn btn-night flex-1">Appliquer</button>{nbFiltres > 0 && <Link href={lien({ statut: '', priorite: '', paiement: '', du: '', au: '' })} className="btn btn-secondary">Réinitialiser</Link>}</div>
          </form>
        </details>
      </div>

      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger les commandes. Vérifiez que la migration 011 a bien été exécutée sur Supabase.</p>}

      {commandes.length === 0 && !error ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Scissors size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">{q || nbFiltres ? 'Aucune commande trouvée' : vue === 'actives' ? 'Aucune commande en cours' : 'Rien à afficher ici'}</h2>
          <p className="mt-2 max-w-sm text-muted">{q || nbFiltres ? 'Essayez d’autres mots ou retirez des filtres.' : vue === 'archivees' ? 'Les commandes terminées que vous archivez apparaissent ici, toujours consultables.' : 'Créez une commande pour suivre un vêtement de la prise de mesures jusqu’à la livraison.'}</p>
          {!q && !nbFiltres && vue === 'actives' && permissions.commandes_ecriture && <Link href="/commandes/nouvelle" className="btn btn-primary mt-6"><Plus size={18} />Créer une commande</Link>}
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{count ?? 0} commande{(count ?? 0) > 1 ? 's' : ''}</p>
          <ul className="card divide-y divide-line overflow-hidden">
            {commandes.map((c) => {
              const delai = etatDelai(c.date_livraison_prevue, c.statut);
              const vets = vetsParCommande[c.commande_id] ?? [];
              const resume = vets.slice(0, 2).map((v) => v.libelle || TYPES_VETEMENT[v.type]).join(', ') + (vets.length > 2 ? ` +${vets.length - 2}` : '');
              return (
                <li key={c.commande_id}>
                  <Link href={`/commandes/${c.commande_id}`} className="flex items-center gap-3 px-4 py-4 transition hover:bg-surface2 sm:gap-4 sm:px-5">
                    <span className={`h-10 w-1 shrink-0 rounded-full ${c.priorite === 'urgente' ? 'bg-danger' : c.priorite === 'haute' ? 'bg-warn' : 'bg-line'}`} aria-label={`Priorité ${c.priorite}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span className="font-display font-bold">{c.reference}</span><span className="truncate font-medium">{c.prenom} {c.nom}</span></span>
                      <span className="mt-0.5 block truncate text-sm text-muted">{resume || 'Aucun vêtement'}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`badge ${STATUT[c.statut]?.classes}`}>{STATUT[c.statut]?.court}</span>
                        {delai && <span className={`badge ${delai.classes}`}>{delai.label}</span>}
                        {permissions.paiements && c.statut !== 'annulee' && c.prix_total > 0 && (c.solde > 0 ? <span className="badge bg-warn/15 text-warn">Reste {fmtFcfa(c.solde)}</span> : <span className="badge bg-success/15 text-success">Soldée</span>)}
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
