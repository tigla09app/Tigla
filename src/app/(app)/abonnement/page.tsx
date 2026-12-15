import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Check, Clock, FlaskConical, X } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { aujourdhui, dateLongue, fmtFcfa } from '@/lib/commandes';
import { DUREES, FONCTIONNALITES, limite, PERIODICITES, prixFormule, STATUTS_ABO } from '@/lib/abonnement';
import { ChoixFormule } from '@/components/ChoixFormule';

export const metadata: Metadata = { title: 'Abonnement' };

export default async function Page({ searchParams }: { searchParams: { p?: string } }) {
  const { supabase, membre, droits } = await getContexte();
  if (!membre) return null;
  const id = membre.atelier.id;
  const per = searchParams.p && searchParams.p in PERIODICITES ? searchParams.p : 'mensuel';
  const autorise = membre.role === 'proprietaire' || membre.role === 'gestionnaire';
  const debutMois = aujourdhui().slice(0, 8) + '01';

  if (!droits.disponible) {
    return <div className="card p-8 text-center"><h1 className="text-2xl font-bold">Abonnement</h1><p className="mt-3 text-muted">Le module d’abonnement n’est pas encore activé. Exécutez la migration 012 sur Supabase, puis rechargez cette page.</p></div>;
  }

  const [{ data: formules }, cC, cO, cP, cU, { data: hist }] = await Promise.all([
    supabase.from('formules').select('*').eq('actif', true).order('ordre'),
    supabase.from('clients').select('id', { count: 'exact', head: true }).eq('atelier_id', id).is('archive_le', null),
    supabase.from('commandes').select('id', { count: 'exact', head: true }).eq('atelier_id', id).gte('cree_le', debutMois),
    supabase.from('commande_elements').select('id', { count: 'exact', head: true }).eq('atelier_id', id).not('chemin', 'is', null),
    supabase.from('membres_atelier').select('id', { count: 'exact', head: true }).eq('atelier_id', id).eq('actif', true),
    supabase.from('abonnement_paiements').select('*').eq('atelier_id', id).order('cree_le', { ascending: false }).limit(20),
  ]);
  const liste: any[] = formules ?? [];
  const historique: any[] = hist ?? [];
  const attente = historique.find((h) => h.statut === 'en_attente');
  const f = droits.formule;
  const usages = [
    { l: 'Clients actifs', v: cC.count ?? 0, max: f?.max_clients ?? null },
    { l: 'Commandes créées ce mois-ci', v: cO.count ?? 0, max: f?.max_commandes_mois ?? null },
    { l: 'Photos de tissus et modèles', v: cP.count ?? 0, max: f?.max_photos ?? null },
    { l: 'Utilisateurs', v: cU.count ?? 0, max: f?.max_utilisateurs ?? null },
  ];
  const expire = droits.statut === 'expire';

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold md:text-4xl">Abonnement</h1>
        <p className="mt-2 max-w-2xl text-muted">Votre formule, vos limites d’utilisation et l’historique de vos règlements.</p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-indigo/20 bg-indigo-soft p-4 text-sm text-indigo">
        <FlaskConical size={20} className="mt-0.5 shrink-0" />
        <p><strong>Phase de test.</strong> Les abonnements ne sont pas encore ouverts : vous pouvez découvrir les formules et leurs limites, mais aucun règlement n’est demandé pour le moment. Vos remarques sur la plateforme sont les bienvenues.</p>
      </div>

      <section className="card p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">Formule applicable aujourd’hui</p>
            <div className="mt-1 flex flex-wrap items-center gap-3"><h2 className="text-3xl font-bold">{f?.nom ?? 'Découverte'}</h2><span className={`badge ${expire ? 'bg-danger/15 text-danger' : droits.statut === 'essai' ? 'bg-gold-bright/20 text-gold' : 'bg-success/15 text-success'}`}>{STATUTS_ABO[droits.statut]}</span></div>
            {droits.fin ? <p className="mt-2 flex items-center gap-2 text-[15px]"><Clock size={16} className="text-muted" />{expire ? 'Expirée le ' : droits.statut === 'essai' ? 'Essai gratuit jusqu’au ' : 'Valable jusqu’au '}<strong>{dateLongue(droits.fin)}</strong>{!expire && droits.joursRestants !== null && <span className="text-muted">({droits.joursRestants} jour{droits.joursRestants > 1 ? 's' : ''} restant{droits.joursRestants > 1 ? 's' : ''})</span>}</p> : <p className="mt-2 text-[15px] text-muted">Sans date d’expiration.</p>}
          </div>
        </div>
        {expire && <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-danger/10 p-3.5 text-sm text-danger"><AlertTriangle size={18} className="mt-0.5 shrink-0" />Votre abonnement a expiré. L’atelier fonctionne avec la formule Découverte : toutes vos données sont conservées, mais les limites de cette formule s’appliquent et le calendrier, les paiements et les notifications sont suspendus.</p>}

        {attente && (
          <div className="mt-5 rounded-xl border border-warn/30 bg-warn/10 p-4 text-sm">
            <p className="font-semibold text-warn">Demande enregistrée : formule {liste.find((x) => x.code === attente.formule)?.nom} ({PERIODICITES[attente.periodicite].toLowerCase()})</p>
            <p className="mt-1.5 text-muted">Les abonnements ne sont pas encore ouverts : aucun règlement n’est demandé pour le moment. Votre demande est conservée et vous serez prévenu dès l’ouverture du paiement en ligne.</p>
          </div>
        )}

        <h3 className="mb-3 mt-7 font-semibold">Votre utilisation</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {usages.map((u) => {
            const pct = u.max ? Math.min(100, Math.round((u.v / u.max) * 100)) : 0;
            return (
              <div key={u.l}>
                <div className="flex items-baseline justify-between text-sm"><span>{u.l}</span><span className="font-semibold">{u.v.toLocaleString('fr-FR')} <span className="font-normal text-muted">/ {u.max === null ? 'illimité' : u.max.toLocaleString('fr-FR')}</span></span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface2"><div className={`h-full rounded-full ${pct >= 100 ? 'bg-danger' : pct >= 80 ? 'bg-warn' : 'bg-success'}`} style={{ width: u.max ? `${pct}%` : '8%' }} /></div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-2xl font-bold">Les formules</h2>
        <div className="flex rounded-xl border border-line bg-surface p-1 text-sm font-semibold">
          {Object.entries(PERIODICITES).map(([k, l]) => <Link key={k} href={k === 'mensuel' ? '/abonnement' : `/abonnement?p=${k}`} className={`rounded-lg px-3.5 py-2 ${per === k ? 'bg-night text-white' : 'text-muted'}`}>{l}</Link>)}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {liste.map((x) => {
          const courante = droits.effective === x.code;
          const prix = prixFormule(x, per);
          return (
            <section key={x.code} className={`card flex flex-col p-6 ${x.code === 'professionnelle' ? 'ring-2 ring-gold-bright' : ''}`}>
              <div className="flex items-center justify-between"><h3 className="text-2xl font-bold">{x.nom}</h3>{x.code === 'professionnelle' && <span className="badge bg-gold-bright/20 text-gold">Recommandée</span>}</div>
              <p className="mt-2 min-h-[3rem] text-sm text-muted">{x.description}</p>
              <p className="mt-4 font-display text-3xl font-bold">{x.code === 'decouverte' ? 'Gratuit' : prix ? fmtFcfa(prix) : <span className="text-lg text-muted">Tarif bientôt communiqué</span>}</p>
              {x.code !== 'decouverte' && prix ? <p className="text-sm text-muted">{DUREES[per]}</p> : <p className="text-sm text-muted">&nbsp;</p>}
              <ul className="my-5 space-y-2.5 text-sm">
                <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" />{limite(x.max_clients)} clients actifs</li>
                <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" />{limite(x.max_commandes_mois)} commandes par mois</li>
                <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" />{limite(x.max_photos)} photos</li>
                <li className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" />{limite(x.max_utilisateurs)} utilisateur{x.max_utilisateurs === 1 ? '' : 's'}</li>
                {Object.entries(FONCTIONNALITES).map(([k, l]) => (x.fonctionnalites?.[k] ? <li key={k} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" />{l}</li> : <li key={k} className="flex gap-2.5 text-muted"><X size={16} className="mt-0.5 shrink-0" />{l}</li>))}
              </ul>
              <div className="mt-auto"><ChoixFormule code={x.code} nom={x.nom} periodicite={per} courante={courante} enAttente={attente?.formule === x.code} autorise={autorise} recommande={x.code === 'professionnelle'} /></div>
            </section>
          );
        })}
      </div>

      <section className="card mt-8 p-6">
        <h2 className="text-xl font-bold">Que se passe-t-il si l’abonnement expire ou change ?</h2>
        <ul className="mt-4 space-y-2.5 text-[15px] text-muted">
          <li className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-success" /><span><strong className="text-ink">Vos données sont toujours conservées</strong> : clients, mesures, commandes, photos et paiements ne sont jamais supprimés.</span></li>
          <li className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-success" /><span>L’atelier repasse en formule <strong className="text-ink">Découverte</strong> : ses limites s’appliquent aux nouveaux ajouts. Ce qui dépasse reste consultable.</span></li>
          <li className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-success" /><span>Le calendrier, les paiements et les notifications sont suspendus, puis rétablis dès le renouvellement.</span></li>
          <li className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-success" /><span>Vous êtes prévenu 7 jours, 3 jours et 1 jour avant l’échéance, puis le jour même.</span></li>
        </ul>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="text-xl font-bold">Historique des règlements</h2>
        {historique.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Aucune demande ni règlement pour le moment.</p> : (
          <ul className="mt-4 divide-y divide-line">
            {historique.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5">
                <span className="min-w-0 flex-1"><span className="block font-semibold">{liste.find((x) => x.code === h.formule)?.nom ?? h.formule} · {PERIODICITES[h.periodicite]}</span><span className="text-sm text-muted">{h.statut === 'confirme' && h.periode_debut ? `Du ${dateLongue(h.periode_debut)} au ${dateLongue(h.periode_fin)}` : `Demandé le ${dateLongue(h.cree_le.slice(0, 10))}`}</span></span>
                <span className="font-display font-bold">{h.montant > 0 ? fmtFcfa(h.montant) : '—'}</span>
                <span className={`badge ${h.statut === 'confirme' ? 'bg-success/15 text-success' : h.statut === 'en_attente' ? 'bg-warn/15 text-warn' : 'bg-surface2 text-muted'}`}>{h.statut === 'confirme' ? 'Payé' : h.statut === 'en_attente' ? 'En attente' : h.statut === 'echoue' ? 'Échoué' : 'Annulé'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
