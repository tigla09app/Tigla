import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronDown, Plus, Printer, Ruler } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { CHAMPS, delta, fmt, MODELES, ORDRE, type FicheMesures } from '@/lib/mesures';

export const metadata: Metadata = { title: 'Historique des mesures' };

const dateFr = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

function Valeurs({ f, avant }: { f: FicheMesures; avant?: FicheMesures }) {
  const std = ORDRE.filter((k) => f.mesures[k] !== undefined);
  const lignes = [
    ...std.map((k) => ({ l: CHAMPS[k], v: f.mesures[k], d: delta(f.mesures[k], avant?.mesures[k]) })),
    ...f.champs_perso.map((c) => ({ l: c.label, v: c.valeur, d: delta(c.valeur, avant?.champs_perso.find((x) => x.label === c.label)?.valeur) })),
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-3 lg:grid-cols-4">
      {lignes.map((x) => (
        <div key={x.l} className="bg-surface px-4 py-3">
          <dt className="text-xs text-muted">{x.l}</dt>
          <dd className="mt-0.5 flex items-baseline gap-2">
            <span className="font-display text-xl font-bold">{fmt(x.v)}</span><span className="text-xs text-muted">cm</span>
            {x.d && <span className={`text-xs font-semibold ${x.d.startsWith('+') ? 'text-gold' : 'text-indigo'}`}>{x.d}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase } = await getContexte();
  const { data: c } = await supabase.from('clients').select('id, prenom, nom').eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const { data } = await supabase.from('fiches_mesures').select('id, modele, mesures, champs_perso, prise_le, note')
    .eq('client_id', c.id).order('prise_le', { ascending: false }).order('cree_le', { ascending: false });
  const fiches = (data ?? []) as FicheMesures[];

  return (
    <>
      <Link href={`/clients/${c.id}`} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Fiche de {c.prenom} {c.nom}</Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Mesures</h1>
          <p className="mt-2 text-muted">{fiches.length > 0 ? `${fiches.length} prise${fiches.length > 1 ? 's' : ''} de mesures enregistrée${fiches.length > 1 ? 's' : ''}, de la plus récente à la plus ancienne.` : `Aucune mesure enregistrée pour ${c.prenom}.`}</p>
        </div>
        <Link href={`/clients/${c.id}/mesures/nouvelle`} className="btn btn-primary"><Plus size={18} />{fiches.length ? 'Nouvelle prise de mesures' : 'Prendre les mesures'}</Link>
      </div>

      {fiches.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Ruler size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">Pas encore de mesures</h2>
          <p className="mt-2 max-w-sm text-muted">Enregistrez les mesures une seule fois : vous les retrouverez à chaque nouvelle commande.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {fiches.map((f, i) => (
            <details key={f.id} open={i === 0} className="card group overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">{dateFr(f.prise_le)}</p>
                  <p className="text-sm text-muted">{MODELES[f.modele]?.label} · {Object.keys(f.mesures).length + f.champs_perso.length} mesures</p>
                </div>
                {i === 0 && <span className="badge bg-success/15 text-success">Dernières mesures</span>}
                <ChevronDown size={20} className="shrink-0 text-muted transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <Valeurs f={f} avant={fiches[i + 1]} />
                {fiches[i + 1] && <p className="mt-2 text-xs text-muted">Les écarts indiqués sont comparés à la prise du {dateFr(fiches[i + 1].prise_le)}.</p>}
                <Link href={`/clients/${c.id}/mesures/${f.id}/imprimer`} className="btn btn-secondary mt-4 py-2"><Printer size={16} />Imprimer cette fiche</Link>
                {f.note && <p className="mt-4 rounded-xl bg-surface2 p-3.5 text-sm"><span className="font-semibold">Note : </span>{f.note}</p>}
              </div>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
