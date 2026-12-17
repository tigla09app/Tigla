import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Scissors, Search, Users } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { fmtFcfa } from '@/lib/commandes';
import { STATUT } from '@/lib/statuts';
import { Avatar } from '@/components/Avatar';

export const metadata: Metadata = { title: 'Recherche' };
const motRef = (m: string) => { const t = m.match(/^tg-?(\d+)$/i); return t ? 'TG-' + t[1].padStart(4, '0') : m; };

export default async function Page({ searchParams }: { searchParams: { q?: string } }) {
  const { supabase, membre, permissions } = await getContexte();
  if (!membre) return null;
  const q = (searchParams.q ?? '').trim().slice(0, 60);
  const mots = q.split(/\s+/).map((m) => m.replace(/[,()%*\\"]/g, '')).filter(Boolean);

  let clients: any[] = [], commandes: any[] = [];
  if (mots.length) {
    let rc = supabase.from('clients').select('id, prenom, nom, telephone, client_principal_id, archive_le').eq('atelier_id', membre.atelier.id);
    for (const m of mots) rc = rc.or(`nom.ilike.%${m}%,prenom.ilike.%${m}%,telephone.ilike.%${m}%`);
    let ro = supabase.from('v_commandes_finance').select('commande_id, reference, statut, prenom, nom, solde, prix_total, archive_le').eq('atelier_id', membre.atelier.id);
    for (const m of mots) ro = ro.or(`reference.ilike.%${motRef(m)}%,prenom.ilike.%${m}%,nom.ilike.%${m}%,telephone.ilike.%${m}%`);
    const [a, b] = await Promise.all([rc.order('nom').limit(15), ro.order('modifie_le', { ascending: false }).limit(15)]);
    clients = a.data ?? []; commandes = b.data ?? [];
  }
  const total = clients.length + commandes.length;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold md:text-4xl">Recherche</h1>
        <p className="mt-2 text-muted">Retrouvez un client ou une commande par nom, téléphone ou référence (ex. TG-0012).</p>
      </div>
      <form action="/recherche" method="get" role="search" className="relative mb-8">
        <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input name="q" defaultValue={q} autoFocus={!q} className="input py-3.5 pl-12 text-base" placeholder="Nom, téléphone ou référence" aria-label="Rechercher" autoComplete="off" />
      </form>

      {!q ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Search size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">Que cherchez-vous ?</h2>
          <p className="mt-2 max-w-md text-muted">La recherche parcourt vos clients et leurs proches, ainsi que toutes vos commandes, y compris celles qui sont terminées ou archivées.</p>
        </div>
      ) : total === 0 ? (
        <div className="card px-6 py-14 text-center"><h2 className="text-xl font-bold">Aucun résultat pour « {q} »</h2><p className="mt-2 text-muted">Vérifiez l’orthographe, ou essayez avec une partie du nom ou du numéro.</p></div>
      ) : (
        <div className="space-y-8">
          {clients.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Users size={19} className="text-gold" />Clients <span className="text-sm font-medium text-muted">({clients.length})</span></h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {clients.map((c) => (
                  <li key={c.id}><Link href={`/clients/${c.id}`} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface2">
                    <Avatar nom={`${c.prenom} ${c.nom}`} size={40} />
                    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="truncate font-semibold">{c.prenom} {c.nom}</span>{c.client_principal_id && <span className="badge bg-gold-bright/20 text-gold">Proche</span>}{c.archive_le && <span className="badge bg-surface2 text-muted">Archivé</span>}</span><span className="text-sm text-muted">{c.telephone ?? 'Sans téléphone'}</span></span>
                    <ChevronRight size={18} className="shrink-0 text-muted" />
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
          {commandes.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Scissors size={19} className="text-gold" />Commandes <span className="text-sm font-medium text-muted">({commandes.length})</span></h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {commandes.map((o) => (
                  <li key={o.commande_id}><Link href={`/commandes/${o.commande_id}`} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface2">
                    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="font-display font-bold">{o.reference}</span><span className="truncate font-medium">{o.prenom} {o.nom}</span></span>
                      <span className="mt-1.5 flex flex-wrap gap-2"><span className={`badge ${STATUT[o.statut]?.classes}`}>{STATUT[o.statut]?.court}</span>{o.archive_le && <span className="badge bg-surface2 text-muted">Archivée</span>}{permissions.paiements && o.statut !== 'annulee' && o.prix_total > 0 && o.solde > 0 && <span className="badge bg-warn/15 text-warn">Reste {fmtFcfa(o.solde)}</span>}</span></span>
                    <ChevronRight size={18} className="shrink-0 text-muted" />
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
