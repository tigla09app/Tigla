import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Calendar, CheckCircle2, Circle, PartyPopper, Scissors, UserPlus, Wallet, X } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { aujourdhui, dateCourte, etatDelai, fmtFcfa } from '@/lib/commandes';
import { CLOTUREES, EN_PRODUCTION, STATUT } from '@/lib/statuts';
import { commandesPeriode } from '@/lib/calendrier';
import { calculerCharges, niveauCharge, STYLE_NIVEAU } from '@/lib/charge';
import { ajouterJours, jourLong, JOURS_COURTS, jourSemaine } from '@/lib/dates';

export const metadata: Metadata = { title: 'Tableau de bord' };

function salutation() {
  const h = (new Date().getUTCHours()); // Ouagadougou = UTC
  return h < 18 ? 'Bonjour' : 'Bonsoir';
}

export default async function Page({ searchParams }: { searchParams: { bienvenue?: string } }) {
  const { supabase, profil, membre, permissions } = await getContexte();
  if (!membre) return null;
  const atelierId = membre.atelier.id;
  const capacite = membre.atelier.capacite_jour ?? 8;
  const compter = (f: (q: any) => any) => f(supabase.from('commandes').select('id', { count: 'exact', head: true }).eq('atelier_id', atelierId)).then((r: any) => r.count ?? 0);

  // Toutes les requêtes partent en même temps : une seule attente au lieu de six
  const [nbClients, nbMesures, nNouvelles, nEnCours, nPretes, nRetard, nCommandes, urgencesRes, semaineCmd, soldesRes, paiementsRes] = await Promise.all([
    supabase.from('clients').select('id', { count: 'exact', head: true }).eq('atelier_id', atelierId).is('client_principal_id', null).is('archive_le', null).then((r: any) => r.count ?? 0),
    supabase.from('fiches_mesures').select('id', { count: 'exact', head: true }).eq('atelier_id', atelierId).then((r: any) => r.count ?? 0),
    compter((q) => q.eq('statut', 'nouvelle')),
    compter((q) => q.in('statut', EN_PRODUCTION.filter((s) => s !== 'nouvelle'))),
    compter((q) => q.eq('statut', 'prete')),
    compter((q) => q.not('statut', 'in', `(${CLOTUREES.join(',')})`).lt('date_livraison_prevue', aujourdhui())),
    compter((q) => q),
    supabase.from('commandes').select('id, reference, statut, priorite, date_livraison_prevue, client:clients(prenom, nom)')
      .eq('atelier_id', atelierId).not('statut', 'in', `(${CLOTUREES.join(',')})`)
      .or(`date_livraison_prevue.lte.${new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)},priorite.eq.urgente`)
      .order('date_livraison_prevue', { ascending: true }).limit(6),
    commandesPeriode(supabase, atelierId, aujourdhui(), ajouterJours(aujourdhui(), 6)),
    supabase.from('v_commandes_finance').select('solde').gt('solde', 0).neq('statut', 'annulee').limit(2000),
    supabase.from('paiements').select('id', { count: 'exact', head: true }).eq('atelier_id', atelierId).then((r: any) => r.count ?? 0),
  ]);
  const clients = nbClients as number, mesures = nbMesures as number, nPaiements = paiementsRes as number;
  const urgences: any[] = ((urgencesRes as any).data as any[]) ?? [];
  const chSemaine = calculerCharges(semaineCmd as any[]);
  const semaine = Array.from({ length: 7 }, (_, i) => { const d = ajouterJours(aujourdhui(), i); const c = chSemaine[d]; return { d, n: c?.commandes ?? 0, niveau: niveauCharge(c?.points ?? 0, capacite), points: c?.points ?? 0 }; });
  const livAujourdhui = semaine[0].n; const livSemaine = semaine.reduce((t, j) => t + j.n, 0);
  const jourSurcharge = semaine.find((j) => j.niveau === 'surcharge');
  const totalDu = (((soldesRes as any).data ?? []) as any[]).reduce((t: number, r: any) => t + Number(r.solde), 0);
  const prenom = (profil?.nom_complet ?? '').split(' ')[0];
  const stats = [
    { l: 'Clients', v: String(clients) },
    { l: 'Nouvelles commandes', v: String(nNouvelles) },
    { l: 'En cours', v: String(nEnCours) },
    { l: 'Prêtes', v: String(nPretes) },
    { l: 'En retard', v: String(nRetard), alerte: nRetard > 0 },
    { l: 'Soldes à encaisser', v: permissions.paiements ? fmtFcfa(totalDu) : '—' },
  ];
  const etapes = [
    { t: 'Ouvrir votre atelier', ok: true },
    { t: 'Ajouter votre premier client', ok: clients > 0 },
    { t: 'Enregistrer des mesures', ok: mesures > 0 },
    { t: 'Créer votre première commande', ok: nCommandes > 0 },
    { t: 'Enregistrer une avance', ok: nPaiements > 0 },
  ];
  const actions = [
    { l: 'Nouveau client', Icon: UserPlus, href: '/clients/nouveau' }, { l: 'Nouvelle commande', Icon: Scissors, href: '/commandes/nouvelle' },
    { l: 'Saisir un paiement', Icon: Wallet, href: '/paiements' }, { l: 'Calendrier', Icon: Calendar, href: '/calendrier' },
  ];

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold md:text-4xl">{salutation()}{prenom ? `, ${prenom}` : ''}</h1>
        <p className="mt-2 text-muted">Voici l’état de {membre?.atelier.nom}.</p>
      </div>

      {searchParams.bienvenue && (
        <div className="relative mb-8 overflow-hidden rounded-2xl bg-night p-6 text-white sm:p-8">
          <div className="pagne absolute inset-y-0 right-0 w-6 sm:w-10" aria-hidden />
          <Link href="/tableau-de-bord" aria-label="Fermer" className="absolute right-10 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 sm:right-14"><X size={18} /></Link>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-bright/20 text-gold-bright"><PartyPopper size={22} /></span>
          <h2 className="mt-4 text-2xl font-bold">Votre atelier est ouvert !</h2>
          <p className="mt-1.5 max-w-xl text-white/70">« {membre.atelier.nom} » est prêt. Commencez par ajouter votre premier client : ses mesures et ses commandes suivront en quelques gestes.</p>
          <Link href="/clients/nouveau" className="btn btn-primary mt-5"><UserPlus size={17} />Ajouter mon premier client</Link>
        </div>
      )}

      {jourSurcharge && (
        <Link href={`/calendrier?jour=${jourSurcharge.d}`} className="mb-6 flex items-center gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-danger hover:bg-danger/15">
          <AlertTriangle size={20} className="shrink-0" />
          <span className="flex-1 text-sm font-semibold">Surcharge prévue {jourSurcharge.d === aujourdhui() ? 'aujourd’hui' : jourLong(jourSurcharge.d)} : {String(jourSurcharge.points).replace('.', ',')} points pour {capacite} de capacité.</span>
        </Link>
      )}

      <section aria-label="Synthèse" className="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.l} className="bg-surface p-5">
            <p className={`font-display text-2xl font-bold sm:text-3xl ${s.alerte ? 'text-danger' : ''}`}>{s.v}</p>
            <p className="mt-1 text-sm text-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map(({ l, Icon, href }: any) => href
          ? <Link key={l} href={href} className={`btn ${l === 'Nouveau client' ? 'btn-primary' : 'btn-secondary'}`}><Icon size={17} />{l}</Link>
          : <button key={l} disabled title="Disponible dans une prochaine étape" className="btn btn-secondary"><Icon size={17} />{l}</button>)}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Mes urgences</h2>
          {urgences.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-success"><CheckCircle2 size={24} /></span>
              <p className="mt-4 font-semibold">Rien d’urgent pour le moment</p>
              <p className="mt-1 max-w-sm text-sm text-muted">Les livraisons imminentes, les retards et les commandes urgentes apparaîtront ici.</p>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-line">
              {urgences.map((o) => {
                const d = etatDelai(o.date_livraison_prevue, o.statut);
                return (
                  <li key={o.id}>
                    <Link href={`/commandes/${o.id}`} className="flex items-center gap-3 py-3.5 hover:opacity-80">
                      <span className={`h-9 w-1 shrink-0 rounded-full ${o.priorite === 'urgente' ? 'bg-danger' : 'bg-line'}`} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{o.reference} · {o.client?.prenom} {o.client?.nom}</span><span className="text-sm text-muted">{STATUT[o.statut]?.court} · livraison {dateCourte(o.date_livraison_prevue)}</span></span>
                      {d && <span className={`badge shrink-0 ${d.classes}`}>{d.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Cette semaine</h2><Link href="/calendrier" className="text-sm font-semibold text-gold hover:underline">Calendrier</Link></div>
          <p className="mt-1 text-sm text-muted">{livAujourdhui} livraison{livAujourdhui > 1 ? 's' : ''} aujourd’hui · {livSemaine} sur 7 jours</p>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {semaine.map((j) => (
              <Link key={j.d} href={`/calendrier?jour=${j.d}`} className="flex flex-col items-center gap-1 rounded-xl border border-line py-2 hover:bg-surface2" aria-label={`${jourLong(j.d)} : ${j.n} livraison${j.n > 1 ? 's' : ''}`}>
                <span className="text-[11px] font-medium text-muted">{JOURS_COURTS[jourSemaine(j.d)]}</span>
                <span className="text-sm font-semibold">{parseInt(j.d.slice(8), 10)}</span>
                <span className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold ${j.n ? STYLE_NIVEAU[j.niveau].classes : 'text-muted'}`}>{j.n || '·'}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Prise en main</h2>
          <p className="mt-1 text-sm text-muted">Les étapes pour faire vivre votre atelier sur Tiigla.</p>
          <ol className="mt-5 space-y-3.5">
            {etapes.map((e) => (
              <li key={e.t} className="flex items-center gap-3 text-[15px]">
                {e.ok ? <CheckCircle2 size={20} className="shrink-0 text-success" /> : <Circle size={20} className="shrink-0 text-line" />}
                <span className={e.ok ? 'text-muted line-through' : ''}>{e.t}</span>
                {e.v && <span className="badge ml-auto bg-surface2 text-muted">{e.v}</span>}
              </li>
            ))}
          </ol>
        </section>
        </div>
      </div>
    </>
  );
}
