import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, ChevronRight, Receipt, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { Verrouille } from '@/components/Verrouille';
import { aujourdhui, dateCourte, etatDelai, fmtFcfa, MODES_PAIEMENT } from '@/lib/commandes';
import { STATUT } from '@/lib/statuts';

export const metadata: Metadata = { title: 'Paiements' };
const VUES = [{ cle: 'dus', label: 'À encaisser' }, { cle: 'regles', label: 'Réglées' }, { cle: 'historique', label: 'Historique des versements' }];

export default async function Page({ searchParams }: { searchParams: { vue?: string } }) {
  const { supabase, membre, droits, permissions } = await getContexte();
  if (!membre) return null;
  if (droits.fonctionnalites.paiements === false) return <><h1 className="mb-6 text-3xl font-bold md:text-4xl">Paiements</h1><Verrouille titre="Le suivi des paiements n’est pas inclus dans votre formule" /></>;
  if (!permissions.paiements) return <><h1 className="mb-6 text-3xl font-bold md:text-4xl">Paiements</h1><Verrouille sansBouton titre="Accès aux paiements non autorisé" texte="Votre rôle ne donne pas accès aux paiements. Demandez au responsable de l’atelier de vous l’accorder." /></>;
  const vue = VUES.some((v) => v.cle === searchParams.vue) ? searchParams.vue! : 'dus';
  const debutMois = aujourdhui().slice(0, 8) + '01';

  const [dus, mois, liste] = await Promise.all([
    supabase.from('v_commandes_finance').select('solde').gt('solde', 0).neq('statut', 'annulee').limit(2000),
    supabase.from('paiements').select('montant').is('annule_le', null).gte('paye_le', debutMois).limit(5000),
    vue === 'historique'
      ? supabase.from('paiements').select('id, commande_id, numero_recu, montant, mode, nature, paye_le, annule_le, commande:commandes(reference, client:clients(prenom, nom))').order('paye_le', { ascending: false }).order('cree_le', { ascending: false }).limit(50)
      : vue === 'regles'
        ? supabase.from('v_commandes_finance').select('*').lte('solde', 0).gt('prix_total', 0).neq('statut', 'annulee').order('date_livraison_prevue', { ascending: false }).limit(50)
        : supabase.from('v_commandes_finance').select('*').gt('solde', 0).neq('statut', 'annulee').order('date_livraison_prevue', { ascending: true, nullsFirst: false }).limit(100),
  ]);
  const totalDu = (dus.data ?? []).reduce((t: number, r: any) => t + Number(r.solde), 0);
  const encaisseMois = (mois.data ?? []).reduce((t: number, r: any) => t + Number(r.montant), 0);
  const lignes: any[] = (liste.data as any[]) ?? [];
  const erreur = liste.error || dus.error;

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold md:text-4xl">Paiements</h1>
        <p className="mt-2 max-w-2xl text-muted">Avances, versements et soldes de toutes vos commandes. Pour encaisser, ouvrez la commande concernée.</p>
      </div>

      <section className="card grid gap-px overflow-hidden bg-line sm:grid-cols-3" aria-label="Synthèse financière">
        {[
          { l: 'Soldes à encaisser', v: fmtFcfa(totalDu), c: totalDu > 0 ? 'text-warn' : '' },
          { l: 'Encaissé ce mois-ci', v: fmtFcfa(encaisseMois), c: 'text-success' },
          { l: 'Commandes avec un solde', v: String((dus.data ?? []).length), c: '' },
        ].map((k) => <div key={k.l} className="bg-surface p-5"><p className={`font-display text-2xl font-bold sm:text-3xl ${k.c}`}>{k.v}</p><p className="mt-1 text-sm text-muted">{k.l}</p></div>)}
      </section>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {VUES.map((v) => <Link key={v.cle} href={v.cle === 'dus' ? '/paiements' : `/paiements?vue=${v.cle}`} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${vue === v.cle ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted hover:text-ink'}`}>{v.label}</Link>)}
      </div>

      {erreur && <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger les paiements. Vérifiez que la migration 008 a bien été exécutée sur Supabase.</p>}

      {lignes.length === 0 && !erreur ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">{vue === 'dus' ? <CheckCircle2 size={26} /> : <Wallet size={26} />}</span>
          <h2 className="mt-5 text-xl font-bold">{vue === 'dus' ? 'Aucun solde à encaisser' : vue === 'regles' ? 'Aucune commande réglée pour l’instant' : 'Aucun paiement enregistré'}</h2>
          <p className="mt-2 max-w-sm text-muted">{vue === 'dus' ? 'Toutes vos commandes sont réglées, ou n’ont pas encore de prix renseigné.' : 'Les paiements apparaîtront ici dès leur enregistrement sur une commande.'}</p>
        </div>
      ) : vue === 'historique' ? (
        <ul className="card mt-5 divide-y divide-line overflow-hidden">
          {lignes.map((p) => (
            <li key={p.id}>
              <Link href={`/commandes/${p.commande_id}/recu/${p.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface2 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success"><Receipt size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.commande?.client?.prenom} {p.commande?.client?.nom} · {p.commande?.reference}</span><span className="text-sm text-muted">{dateCourte(p.paye_le)} · {MODES_PAIEMENT[p.mode]} · {p.numero_recu}</span></span>
                <span className={`font-display font-bold ${p.annule_le ? 'text-muted line-through' : ''}`}>{fmtFcfa(p.montant)}</span>
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="card mt-5 divide-y divide-line overflow-hidden">
          {lignes.map((r) => {
            const d = etatDelai(r.date_livraison_prevue, r.statut);
            const pct = r.prix_total > 0 ? Math.min(100, Math.round((r.total_paye / r.prix_total) * 100)) : 0;
            return (
              <li key={r.commande_id}>
                <Link href={`/commandes/${r.commande_id}#paiement`} className="flex items-center gap-4 px-4 py-4 hover:bg-surface2 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span className="font-display font-bold">{r.reference}</span><span className="truncate font-medium">{r.prenom} {r.nom}</span></span>
                    <span className="mt-2 flex items-center gap-3"><span className="h-1.5 w-28 overflow-hidden rounded-full bg-surface2"><span className="block h-full rounded-full bg-gold-bright" style={{ width: `${pct}%` }} /></span><span className="text-xs text-muted">{fmtFcfa(r.total_paye)} sur {fmtFcfa(r.prix_total)}</span></span>
                    <span className="mt-2 flex flex-wrap gap-2"><span className={`badge ${STATUT[r.statut]?.classes}`}>{STATUT[r.statut]?.court}</span>{d && <span className={`badge ${d.classes}`}>{d.label}</span>}</span>
                  </span>
                  <span className="text-right">{vue === 'dus' ? <><span className="block font-display text-lg font-bold text-warn">{fmtFcfa(r.solde)}</span><span className="text-xs text-muted">à encaisser</span></> : <span className="badge bg-success/15 text-success">Soldée</span>}</span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
