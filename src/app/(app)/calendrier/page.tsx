import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, Scissors, Shirt } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { Verrouille } from '@/components/Verrouille';
import { aujourdhui, TYPES_VETEMENT } from '@/lib/commandes';
import { STATUT } from '@/lib/statuts';
import { ajouterJours, jourCourt, jourLong, jourSemaine, JOURS_COURTS, moisSuivant, titreMois } from '@/lib/dates';
import { commandesPeriode } from '@/lib/calendrier';
import { calculerCharges, niveauCharge, proposerDates, STYLE_NIVEAU } from '@/lib/charge';

export const metadata: Metadata = { title: 'Calendrier' };

export default async function Page({ searchParams }: { searchParams: { mois?: string; jour?: string; vue?: string } }) {
  const { supabase, membre, droits } = await getContexte();
  if (!membre) return null;
  if (droits.fonctionnalites.calendrier === false) return <><h1 className="mb-6 text-3xl font-bold md:text-4xl">Calendrier</h1><Verrouille titre="Le calendrier n’est pas inclus dans votre formule" /></>;
  const capacite = membre.atelier.capacite_jour ?? 8;
  const auj = aujourdhui();
  const agenda = searchParams.vue === 'agenda';
  const jourParam = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.jour ?? '') ? searchParams.jour! : null;
  const mois = /^\d{4}-\d{2}$/.test(searchParams.mois ?? '') ? searchParams.mois! : (jourParam ?? auj).slice(0, 7);
  const premier = `${mois}-01`;
  const debutGrille = ajouterJours(premier, -jourSemaine(premier));
  const finGrille = ajouterJours(debutGrille, 41);

  const debut = agenda ? auj : debutGrille;
  const fin = agenda ? ajouterJours(auj, 30) : finGrille;
  const [commandes, retardsRes] = await Promise.all([
    commandesPeriode(supabase, membre.atelier.id, debut, fin),
    supabase.from('commandes').select('id', { count: 'exact', head: true }).eq('atelier_id', membre.atelier.id)
      .not('statut', 'in', '(livree,annulee)').lt('date_livraison_prevue', auj),
  ]);
  const nbRetards = retardsRes.count ?? 0;
  const charges = calculerCharges(commandes);
  const livraisons: Record<string, any[]> = {}; const essayages: Record<string, any[]> = {};
  for (const c of commandes) {
    if (c.date_livraison_prevue) (livraisons[c.date_livraison_prevue] ??= []).push(c);
    if (c.date_essayage) (essayages[c.date_essayage] ??= []).push(c);
  }
  const lienMois = (m: string) => `/calendrier?mois=${m}`;
  const bascule = (v: 'mois' | 'agenda') => (v === 'agenda' ? '/calendrier?vue=agenda' : '/calendrier');

  const Carte = ({ c, type }: { c: any; type: 'livraison' | 'essayage' }) => {
    const vets = (c.vetements ?? []) as any[];
    return (
      <li>
        <Link href={`/commandes/${c.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3.5 hover:bg-surface2">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${type === 'livraison' ? 'bg-gold-bright/20 text-gold' : 'bg-indigo-soft text-indigo'}`}>{type === 'livraison' ? <Scissors size={18} /> : <Shirt size={18} />}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{c.reference} · {c.client?.prenom} {c.client?.nom}</span>
            <span className="block truncate text-sm text-muted">{vets.map((v) => v.libelle || TYPES_VETEMENT[v.type]).join(', ') || 'Aucun vêtement'}</span>
          </span>
          <span className={`badge shrink-0 ${STATUT[c.statut]?.classes}`}>{STATUT[c.statut]?.court}</span>
        </Link>
      </li>
    );
  };

  const entete = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold md:text-4xl">Calendrier</h1>
        <p className="mt-2 max-w-2xl text-muted">Vos livraisons et essayages, avec l’alerte avant de promettre une date sur une journée déjà pleine.</p>
      </div>
      <div className="flex rounded-xl border border-line bg-surface p-1 text-sm font-semibold">
        <Link href={bascule('mois')} className={`rounded-lg px-4 py-2 ${!agenda ? 'bg-night text-white' : 'text-muted'}`}>Mois</Link>
        <Link href={bascule('agenda')} className={`rounded-lg px-4 py-2 ${agenda ? 'bg-night text-white' : 'text-muted'}`}>Agenda</Link>
      </div>
    </div>
  );
  const bandeauRetards = nbRetards > 0 && (
    <Link href="/commandes?vue=retard" className="mb-6 flex items-center gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-danger hover:bg-danger/15">
      <AlertTriangle size={20} className="shrink-0" />
      <span className="flex-1 text-sm font-semibold">{nbRetards} commande{nbRetards > 1 ? 's' : ''} en retard de livraison</span>
      <ChevronRight size={18} />
    </Link>
  );

  /* ---------- Vue Agenda : les 30 prochains jours ---------- */
  if (agenda) {
    const jours = Array.from(new Set([...Object.keys(livraisons), ...Object.keys(essayages)])).filter((d) => d >= auj).sort();
    return (
      <>
        {entete}{bandeauRetards}
        {jours.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><CalendarDays size={26} /></span>
            <h2 className="mt-5 text-xl font-bold">Rien de prévu ces 30 prochains jours</h2>
            <p className="mt-2 max-w-sm text-muted">Les livraisons et essayages de vos commandes apparaîtront ici.</p>
            <Link href="/commandes/nouvelle" className="btn btn-primary mt-6">Créer une commande</Link>
          </div>
        ) : (
          <div className="space-y-5">
            {jours.map((d) => {
              const ch = charges[d]; const niv = niveauCharge(ch?.points ?? 0, capacite);
              return (
                <section key={d} className="card p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold capitalize">{d === auj ? 'Aujourd’hui' : jourLong(d)}</h2>
                    {ch && <span className={`badge ${STYLE_NIVEAU[niv].classes}`}>{STYLE_NIVEAU[niv].label} · {String(ch.points).replace('.', ',')}/{capacite}</span>}
                  </div>
                  <ul className="space-y-2">
                    {(livraisons[d] ?? []).map((c) => <Carte key={'l' + c.id} c={c} type="livraison" />)}
                    {(essayages[d] ?? []).map((c) => <Carte key={'e' + c.id} c={c} type="essayage" />)}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </>
    );
  }

  /* ---------- Vue Mois ---------- */
  const jourChoisi = jourParam ?? (auj.startsWith(mois) ? auj : premier);
  const chJour = charges[jourChoisi] ?? { commandes: 0, vetements: 0, points: 0 };
  const nivJour = niveauCharge(chJour.points, capacite);
  const pct = Math.min(100, Math.round((chJour.points / capacite) * 100));
  let alternatives: { date: string; points: number }[] = [];
  if ((nivJour === 'chargee' || nivJour === 'surcharge') && jourChoisi >= auj) {
    const suite = await commandesPeriode(supabase, membre.atelier.id, jourChoisi, ajouterJours(jourChoisi, 22));
    alternatives = proposerDates(calculerCharges(suite), jourChoisi, capacite, 2);
  }
  const jours = Array.from({ length: 42 }, (_, i) => ajouterJours(debutGrille, i));

  return (
    <>
      {entete}{bandeauRetards}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-hidden" aria-label={`Calendrier de ${titreMois(mois)}`}>
          <div className="flex items-center justify-between border-b border-line p-4">
            <Link href={lienMois(moisSuivant(mois, -1))} className="btn-icon" aria-label="Mois précédent"><ChevronLeft size={20} /></Link>
            <div className="text-center"><h2 className="font-display text-xl font-bold capitalize">{titreMois(mois)}</h2>{mois !== auj.slice(0, 7) && <Link href="/calendrier" className="text-xs font-semibold text-gold hover:underline">Revenir à aujourd’hui</Link>}</div>
            <Link href={lienMois(moisSuivant(mois, 1))} className="btn-icon" aria-label="Mois suivant"><ChevronRight size={20} /></Link>
          </div>
          <div className="grid grid-cols-7 border-b border-line bg-surface2 text-center text-xs font-semibold text-muted">{JOURS_COURTS.map((j) => <div key={j} className="py-2">{j}</div>)}</div>
          <div className="grid grid-cols-7">
            {jours.map((d) => {
              const nl = (livraisons[d] ?? []).length; const ne = (essayages[d] ?? []).length;
              const ch = charges[d]; const niv = niveauCharge(ch?.points ?? 0, capacite);
              const retard = d < auj && nl > 0;
              const classesBadge = retard ? 'bg-danger/15 text-danger' : STYLE_NIVEAU[niv].classes;
              return (
                <Link key={d} href={`/calendrier?mois=${mois}&jour=${d}`} aria-label={`${jourLong(d)} : ${nl} livraison${nl > 1 ? 's' : ''}, ${ne} essayage${ne > 1 ? 's' : ''}`} aria-current={d === jourChoisi ? 'date' : undefined}
                  className={`flex min-h-[3.9rem] flex-col items-center gap-1 border-b border-r border-line p-1 transition hover:bg-surface2 sm:min-h-[6rem] sm:items-start sm:p-2 ${d.slice(0, 7) !== mois ? 'bg-surface2/50 text-muted' : ''} ${d === jourChoisi ? 'bg-gold-bright/10 ring-2 ring-inset ring-gold-bright' : ''}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${d === auj ? 'bg-night text-white' : ''}`}>{parseInt(d.slice(8), 10)}</span>
                  {nl > 0 && <span className={`badge px-2 py-0.5 text-[11px] ${classesBadge}`}>{nl}<span className="ml-1 hidden sm:inline">livr.</span></span>}
                  {ne > 0 && <span className="text-[11px] font-semibold text-indigo"><span aria-hidden>●</span> {ne}<span className="hidden sm:inline"> essay.</span></span>}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 p-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success" />Charge normale</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-warn" />Journée chargée</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-danger" />Surcharge ou retard</span>
            <span className="flex items-center gap-1.5"><span className="text-indigo">●</span>Essayage</span>
          </div>
        </section>

        <section className="card h-fit p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold capitalize">{jourChoisi === auj ? 'Aujourd’hui' : jourLong(jourChoisi)}</h2>
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm"><span className={`badge ${STYLE_NIVEAU[nivJour].classes}`}>{STYLE_NIVEAU[nivJour].label}</span><span className="text-muted">{String(chJour.points).replace('.', ',')} / {capacite} points</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface2"><div className={`h-full rounded-full ${STYLE_NIVEAU[nivJour].barre}`} style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-xs text-muted">{chJour.commandes} commande{chJour.commandes > 1 ? 's' : ''} à livrer · {chJour.vetements} vêtement{chJour.vetements > 1 ? 's' : ''}</p>
          </div>

          {(nivJour === 'chargee' || nivJour === 'surcharge') && (
            <div className={`mt-4 rounded-xl border p-3.5 text-sm ${nivJour === 'surcharge' ? 'border-danger/30 bg-danger/10 text-danger' : 'border-warn/30 bg-warn/10 text-warn'}`}>
              <p className="font-semibold">Évitez de promettre une nouvelle livraison ce jour-là.</p>
              {alternatives.length > 0 && <p className="mt-1.5">Dates plus libres : {alternatives.map((a, i) => <span key={a.date}>{i > 0 && ', '}<Link href={`/calendrier?mois=${a.date.slice(0, 7)}&jour=${a.date}`} className="font-semibold underline">{jourCourt(a.date)}</Link></span>)}</p>}
            </div>
          )}

          {(livraisons[jourChoisi] ?? []).length > 0 && <><h3 className="mb-2 mt-6 text-sm font-semibold text-muted">Livraisons</h3><ul className="space-y-2">{livraisons[jourChoisi].map((c) => <Carte key={'l' + c.id} c={c} type="livraison" />)}</ul></>}
          {(essayages[jourChoisi] ?? []).length > 0 && <><h3 className="mb-2 mt-6 text-sm font-semibold text-muted">Essayages</h3><ul className="space-y-2">{essayages[jourChoisi].map((c) => <Carte key={'e' + c.id} c={c} type="essayage" />)}</ul></>}
          {!(livraisons[jourChoisi]?.length || essayages[jourChoisi]?.length) && <p className="mt-6 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Rien de prévu ce jour-là.</p>}
          <Link href="/commandes/nouvelle" className="btn btn-secondary mt-6 w-full">Nouvelle commande</Link>
        </section>
      </div>
    </>
  );
}
