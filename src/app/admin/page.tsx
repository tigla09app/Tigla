import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { getAdmin } from '@/lib/admin';
import { fmtFcfa } from '@/lib/commandes';

export const metadata: Metadata = { title: 'Vue d’ensemble' };
const FORMULES: Record<string, string> = { decouverte: 'Découverte', professionnelle: 'Professionnelle', atelier: 'Atelier' };

export default async function Page() {
  const { supabase } = await getAdmin();
  const [ind, dem, ass] = await Promise.all([
    supabase.rpc('admin_indicateurs'), supabase.rpc('admin_demandes_abonnement', { p_statut: 'en_attente' }), supabase.rpc('admin_assistance', { p_statut: 'ouverte' }),
  ]);
  if (ind.error) return <div className="card p-8 text-center"><h1 className="text-2xl font-bold">Administration</h1><p className="mt-3 text-muted">Les fonctions d’administration ne sont pas disponibles : {ind.error.message}. Vérifiez que la migration 013 a été exécutée.</p></div>;
  const i: any = ind.data;
  const kpis: [string, number, string?][] = [
    ['Ateliers inscrits', i.ateliers], ['Nouveaux (30 jours)', i.nouveaux_30j], ['Utilisateurs actifs (7 jours)', i.actifs_7j], ['Abonnements payants', i.abonnements_payants],
    ['Périodes d’essai en cours', i.essais], ['Essais finissant sous 7 jours', i.essais_7j, i.essais_7j > 0 ? 'text-warn' : ''], ['Abonnements expirés', i.expires], ['Ateliers suspendus', i.ateliers_suspendus, i.ateliers_suspendus > 0 ? 'text-danger' : ''],
  ];
  const parFormule: Record<string, number> = i.par_formule ?? {};
  const total = Object.values(parFormule).reduce((t, n) => t + Number(n), 0) || 1;
  const demandes: any[] = (dem.data as any[]) ?? [], tickets: any[] = (ass.data as any[]) ?? [];

  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Vue d’ensemble</h1>
      <p className="mb-8 mt-2 text-muted">L’activité de la plateforme, sans accès aux données métier des ateliers.</p>

      <section className="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4" aria-label="Indicateurs">
        {kpis.map(([l, v, c]) => <div key={l} className="bg-surface p-5"><p className={`font-display text-3xl font-bold ${c ?? ''}`}>{Number(v).toLocaleString('fr-FR')}</p><p className="mt-1 text-sm text-muted">{l}</p></div>)}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Ateliers par formule</h2>
          <ul className="mt-4 space-y-3">
            {Object.keys(FORMULES).map((k) => { const n = Number(parFormule[k] ?? 0); return (
              <li key={k}><div className="flex justify-between text-sm"><span>{FORMULES[k]}</span><span className="font-semibold">{n}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-gold-bright" style={{ width: `${Math.round((n / total) * 100)}%` }} /></div></li>
            ); })}
          </ul>
          <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">
            <div><dt className="text-xs text-muted">Clients</dt><dd className="font-display text-xl font-bold">{Number(i.clients).toLocaleString('fr-FR')}</dd></div>
            <div><dt className="text-xs text-muted">Commandes (30 j)</dt><dd className="font-display text-xl font-bold">{Number(i.commandes_30j).toLocaleString('fr-FR')}</dd></div>
            <div><dt className="text-xs text-muted">Photos</dt><dd className="font-display text-xl font-bold">{Number(i.photos).toLocaleString('fr-FR')}</dd></div>
          </dl>
        </section>

        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Demandes d’abonnement</h2><Link href="/admin/abonnements" className="text-sm font-semibold text-gold hover:underline">Tout voir</Link></div>
            {demandes.length === 0 ? <p className="mt-4 text-sm text-muted">Aucune demande en attente.</p> : (
              <ul className="mt-3 divide-y divide-line">{demandes.slice(0, 5).map((d) => <li key={d.id}><Link href="/admin/abonnements" className="flex items-center gap-3 py-3 hover:opacity-80"><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{d.atelier_nom}</span><span className="text-sm text-muted">{FORMULES[d.formule]} · {d.periodicite}{d.montant > 0 ? ` · ${fmtFcfa(d.montant)}` : ''}</span></span><ChevronRight size={17} className="text-muted" /></Link></li>)}</ul>
            )}
          </section>
          <section className="card p-6">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Assistance ouverte</h2><Link href="/admin/assistance" className="text-sm font-semibold text-gold hover:underline">Tout voir</Link></div>
            {tickets.length === 0 ? <p className="mt-4 text-sm text-muted">Aucune demande en attente de réponse.</p> : (
              <ul className="mt-3 divide-y divide-line">{tickets.slice(0, 5).map((t) => <li key={t.id}><Link href="/admin/assistance" className="flex items-center gap-3 py-3 hover:opacity-80"><AlertTriangle size={17} className="shrink-0 text-warn" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{t.sujet}</span><span className="text-sm text-muted">{t.atelier_nom}</span></span></Link></li>)}</ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
