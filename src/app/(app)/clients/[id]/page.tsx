import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, ArchiveRestore, ArrowLeft, MapPin, Pencil, Phone, Plus, Ruler, Scissors, UserPlus, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { archiverClient, restaurerClient } from '@/app/actions/clients';
import { ConfirmForm } from '@/components/ConfirmForm';
import { CATEGORIES, estUuid, initiales, RELATIONS } from '@/lib/clients';
import { CHAMPS, fmt, MODELES, ORDRE } from '@/lib/mesures';
import { STATUT } from '@/lib/statuts';
import { dateCourte, fmtFcfa } from '@/lib/commandes';

export const metadata: Metadata = { title: 'Fiche client' };

const dateFr = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase, permissions } = await getContexte();
  const { data: c } = await supabase.from('clients').select('*').eq('id', params.id).maybeSingle();
  if (!c) notFound();

  const estProche = !!c.client_principal_id;
  const idPrincipal = c.client_principal_id ?? c.id;
  const [{ data: principal }, { data: proches }] = await Promise.all([
    estProche ? supabase.from('clients').select('id, nom, prenom, telephone').eq('id', idPrincipal).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('clients').select('id, nom, prenom, relation, categorie, archive_le').eq('client_principal_id', idPrincipal).order('prenom'),
  ]);
  const { data: derniere, count: nbFiches } = await supabase.from('fiches_mesures')
    .select('modele, mesures, champs_perso, prise_le', { count: 'exact' }).eq('client_id', c.id)
    .order('prise_le', { ascending: false }).order('cree_le', { ascending: false }).limit(1).maybeSingle();
  const apercu = derniere ? ORDRE.filter((k) => (derniere.mesures as any)[k] !== undefined).slice(0, 4) : [];
  const { data: commandes } = await supabase.from('commandes').select('id, reference, statut, date_livraison_prevue').eq('client_id', c.id).order('cree_le', { ascending: false }).limit(5);
  const { data: soldesClient } = await supabase.from('v_commandes_finance').select('solde').eq('client_id', c.id).gt('solde', 0).neq('statut', 'annulee');
  const soldeClient = (soldesClient ?? []).reduce((t: number, r: any) => t + Number(r.solde), 0);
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
            {permissions.clients_ecriture && (<>
            <Link href={`/clients/${c.id}/modifier`} className="btn btn-secondary"><Pencil size={16} />Modifier</Link>
            {archive ? (
              <form action={restaurerClient}>
                <input type="hidden" name="id" value={c.id} />
                <button className="btn btn-ghost w-full"><ArchiveRestore size={16} />Restaurer</button>
              </form>
            ) : (
              <ConfirmForm action={archiverClient} titre="Archiver ce client ?" message="Sa fiche, ses mesures et ses commandes restent consultables dans « Archivés ». Ses proches sont archivés avec lui." confirmer="Archiver" ton="normal">
                <input type="hidden" name="id" value={c.id} />
                <button className="btn btn-ghost w-full"><Archive size={16} />Archiver</button>
              </ConfirmForm>
            )}
            </>)}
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
            {permissions.clients_ecriture && <Link href={`/clients/nouveau?principal=${idPrincipal}`} className="btn btn-secondary py-2"><UserPlus size={16} />Ajouter un proche</Link>}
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

        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-soft text-indigo"><Ruler size={19} /></span>
              <h2 className="text-xl font-bold">Mesures</h2>
              {derniere && <span className="badge ml-auto bg-surface2 text-muted">{nbFiches} prise{(nbFiches ?? 0) > 1 ? 's' : ''}</span>}
            </div>
            {derniere ? (
              <>
                <p className="mt-4 text-sm text-muted">Dernière prise le {new Date(derniere.prise_le + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · {MODELES[derniere.modele]?.label}</p>
                <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line">
                  {apercu.map((k) => (
                    <div key={k} className="bg-surface px-3.5 py-2.5"><dt className="text-xs text-muted">{CHAMPS[k]}</dt><dd className="font-display text-lg font-bold">{fmt((derniere.mesures as any)[k])} <span className="text-xs font-medium text-muted">cm</span></dd></div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/clients/${c.id}/mesures`} className="btn btn-secondary py-2">Voir l’historique</Link>
                  {permissions.clients_ecriture && <Link href={`/clients/${c.id}/mesures/nouvelle`} className="btn btn-primary py-2"><Plus size={16} />Nouvelle prise</Link>}
                </div>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm text-muted">Aucune mesure enregistrée. Prenez-les une fois, retrouvez-les à chaque commande.</p>
                {permissions.clients_ecriture && <Link href={`/clients/${c.id}/mesures/nouvelle`} className="btn btn-primary mt-4 py-2"><Plus size={16} />Prendre les mesures</Link>}
              </>
            )}
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-bright/20 text-gold"><Scissors size={19} /></span>
              <h2 className="text-xl font-bold">Commandes</h2>
            </div>
            {commandes && commandes.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {commandes.map((o: any) => (
                  <li key={o.id}>
                    <Link href={`/commandes/${o.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:bg-surface2">
                      <span className="font-display font-bold">{o.reference}</span>
                      <span className={`badge ${STATUT[o.statut]?.classes}`}>{STATUT[o.statut]?.court}</span>
                      <span className="ml-auto text-sm text-muted">{dateCourte(o.date_livraison_prevue)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-sm text-muted">Aucune commande pour {c.prenom} pour l’instant.</p>}
            {!archive && permissions.commandes_ecriture && <Link href={`/commandes/nouvelle?client=${c.id}`} className="btn btn-primary mt-4 py-2"><Plus size={16} />Nouvelle commande</Link>}
            {permissions.paiements && <p className={`mt-4 flex items-center gap-2 border-t border-line pt-4 text-sm ${soldeClient > 0 ? 'font-semibold text-warn' : 'text-muted'}`}><Wallet size={16} />{soldeClient > 0 ? `Solde à encaisser : ${fmtFcfa(soldeClient)}` : 'Aucun solde à encaisser'}</p>}
          </section>
        </div>
      </div>
    </>
  );
}
