import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, ArchiveRestore, ArrowLeft, MapPin, Pencil, Phone, Plus, Ruler, Scissors, UserPlus, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { archiverClient, restaurerClient } from '@/app/actions/clients';
import { CATEGORIES, estUuid, initiales, RELATIONS } from '@/lib/clients';

export const metadata: Metadata = { title: 'Fiche client' };

const dateFr = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase } = await getContexte();
  const { data: c } = await supabase.from('clients').select('*').eq('id', params.id).maybeSingle();
  if (!c) notFound();

  const estProche = !!c.client_principal_id;
  const idPrincipal = c.client_principal_id ?? c.id;
  const [{ data: principal }, { data: proches }] = await Promise.all([
    estProche ? supabase.from('clients').select('id, nom, prenom, telephone').eq('id', idPrincipal).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('clients').select('id, nom, prenom, relation, categorie, archive_le').eq('client_principal_id', idPrincipal).order('prenom'),
  ]);
  const archive = !!c.archive_le;
  const famille = (proches ?? []).filter((p) => p.id !== c.id);

  return (
    <>
      <Link href="/clients" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Tous les clients</Link>

      <section className="card p-5 sm:p-7">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-night font-display text-2xl font-bold text-gold-bright">{initiales(c.prenom, c.nom)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold">{c.prenom} {c.nom}</h1>
              {archive && <span className="badge bg-surface2 text-muted">Archivé</span>}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="badge bg-indigo-soft text-indigo">{CATEGORIES[c.categorie]}</span>
              {estProche && c.relation && <span className="badge bg-gold-bright/20 text-gold">{RELATIONS[c.relation]}</span>}
              {!estProche && <span className="badge bg-success/15 text-success">Client principal</span>}
            </div>
            <dl className="mt-5 space-y-2 text-[15px]">
              {c.telephone && <div className="flex items-center gap-2.5"><Phone size={16} className="text-muted" /><a href={`tel:${c.telephone}`} className="font-medium hover:underline">{c.telephone}</a></div>}
              {c.adresse && <div className="flex items-center gap-2.5"><MapPin size={16} className="text-muted" /><span>{c.adresse}</span></div>}
              <p className="text-sm text-muted">Enregistré le {dateFr(c.cree_le)}</p>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2 sm:flex-col">
            <Link href={`/clients/${c.id}/modifier`} className="btn btn-secondary"><Pencil size={16} />Modifier</Link>
            <form action={archive ? restaurerClient : archiverClient}>
              <input type="hidden" name="id" value={c.id} />
              <button className="btn btn-ghost w-full">{archive ? <><ArchiveRestore size={16} />Restaurer</> : <><Archive size={16} />Archiver</>}</button>
            </form>
          </div>
        </div>
        {c.observations && (
          <div className="mt-6 rounded-xl bg-surface2 p-4">
            <p className="text-sm font-semibold">Observations</p>
            <p className="mt-1 whitespace-pre-line text-[15px] text-muted">{c.observations}</p>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Famille</h2>
            <Link href={`/clients/nouveau?principal=${idPrincipal}`} className="btn btn-secondary py-2"><UserPlus size={16} />Ajouter un proche</Link>
          </div>
          {estProche && principal && (
            <Link href={`/clients/${principal.id}`} className="mt-4 flex items-center gap-3 rounded-xl border border-line p-3.5 hover:bg-surface2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-soft text-sm font-bold text-indigo">{initiales(principal.prenom, principal.nom)}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{principal.prenom} {principal.nom}</span><span className="text-sm text-muted">Client principal · {principal.telephone ?? 'Sans téléphone'}</span></span>
            </Link>
          )}
          {famille.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {famille.map((p) => (
                <li key={p.id}>
                  <Link href={`/clients/${p.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3.5 hover:bg-surface2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-bright/20 text-sm font-bold text-gold">{initiales(p.prenom, p.nom)}</span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{p.prenom} {p.nom}{p.archive_le ? ' (archivé)' : ''}</span><span className="text-sm text-muted">{p.relation ? RELATIONS[p.relation] : 'Proche'} · {CATEGORIES[p.categorie]}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : !estProche && (
            <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Aucun proche pour l’instant. Ajoutez un conjoint ou des enfants : chacun aura ses propres mesures et commandes, et vous restez l’interlocuteur principal.</p>
          )}
        </section>

        <section className="card divide-y divide-line">
          {[{ Icon: Ruler, t: 'Mesures', v: 'V3' }, { Icon: Scissors, t: 'Commandes', v: 'V4' }, { Icon: Wallet, t: 'Paiements', v: 'V5' }].map(({ Icon, t, v }) => (
            <div key={t} className="flex items-center gap-3.5 p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface2 text-muted"><Icon size={19} /></span>
              <div><p className="font-semibold">{t}</p><p className="text-sm text-muted">Historique disponible bientôt</p></div>
              <span className="badge ml-auto bg-gold-bright/20 text-gold">{v}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
