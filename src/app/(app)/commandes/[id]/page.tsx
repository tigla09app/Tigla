import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Clock, ExternalLink, Pencil, Ruler, Trash2, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { changerStatutCommande, changerStatutVetement, supprimerElement } from '@/app/actions/commandes';
import { dateLongue, etatDelai, fmtFcfa, LIBELLES_JOURNAL, ORIGINES, PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { PARCOURS, STATUT, SUIVANT } from '@/lib/statuts';
import { StatutSelect } from '@/components/StatutSelect';
import { ElementUploader } from '@/components/ElementUploader';

export const metadata: Metadata = { title: 'Commande' };

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { nouvelle?: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase, membre } = await getContexte();
  if (!membre) return null;

  const { data: c } = await supabase.from('commandes')
    .select('*, client:clients(id, prenom, nom, telephone, client_principal_id), vetements(id, type, libelle, statut, cree_le), commande_elements(id, type, chemin, couleur, description, quantite, origine, cree_le)')
    .eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const cmd: any = c;

  const [{ data: journal }, { data: fiche }, { data: payeur }] = await Promise.all([
    supabase.from('commande_journal').select('id, type, ancien, nouveau, cree_le, auteur:profils(nom_complet)').eq('commande_id', cmd.id).order('cree_le', { ascending: false }).limit(30),
    supabase.from('fiches_mesures').select('id, prise_le').eq('client_id', cmd.client.id).order('prise_le', { ascending: false }).limit(1).maybeSingle(),
    cmd.client.client_principal_id ? supabase.from('clients').select('id, prenom, nom').eq('id', cmd.client.client_principal_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const elements: any[] = (cmd.commande_elements ?? []).sort((a: any, b: any) => a.cree_le.localeCompare(b.cree_le));
  const chemins = elements.map((e) => e.chemin).filter(Boolean) as string[];
  const urls: Record<string, string> = {};
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from('medias').createSignedUrls(chemins, 3600);
    (signes ?? []).forEach((s: any) => { if (s.signedUrl && s.path) urls[s.path] = s.signedUrl; });
  }

  const vetements: any[] = (cmd.vetements ?? []).sort((a: any, b: any) => a.cree_le.localeCompare(b.cree_le));
  const delai = etatDelai(cmd.date_livraison_prevue, cmd.statut);
  const cloturee = cmd.statut === 'livree' || cmd.statut === 'annulee';
  const suivant = SUIVANT[cmd.statut];
  const indexParcours = PARCOURS.indexOf(cmd.statut === 'retouche' ? 'attente_essayage' : cmd.statut);
  const tissus = elements.filter((e) => e.type === 'tissu');
  const modeles = elements.filter((e) => e.type === 'modele');

  const Carte = ({ e }: { e: any }) => (
    <li className="overflow-hidden rounded-2xl border border-line bg-surface">
      {e.chemin && urls[e.chemin] ? (
        <a href={urls[e.chemin]} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square bg-surface2">
          <img src={urls[e.chemin]} alt={e.type === 'tissu' ? 'Photo du tissu' : 'Photo du modèle'} loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-night/70 text-white opacity-0 transition group-hover:opacity-100"><ExternalLink size={15} /></span>
        </a>
      ) : <div className="flex aspect-square items-center justify-center bg-surface2 text-sm text-muted">Sans photo</div>}
      <div className="space-y-1 p-3.5 text-sm">
        {e.type === 'tissu' && (e.couleur || e.quantite) && <p className="font-semibold">{[e.couleur, e.quantite].filter(Boolean).join(' · ')}</p>}
        {e.origine && <span className="badge bg-indigo-soft text-indigo">{ORIGINES[e.origine]}</span>}
        {e.description && <p className="whitespace-pre-line text-muted">{e.description}</p>}
        <form action={supprimerElement} className="pt-1"><input type="hidden" name="id" value={e.id} /><button className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-danger"><Trash2 size={13} />Supprimer</button></form>
      </div>
    </li>
  );

  return (
    <>
      <Link href="/commandes" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Toutes les commandes</Link>

      {searchParams.nouvelle && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm text-success">
          <Check size={20} className="mt-0.5 shrink-0" /><p><strong>Commande créée.</strong> Ajoutez maintenant la photo du tissu et celle du modèle souhaité, plus bas sur cette page.</p>
        </div>
      )}

      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-bold">{cmd.reference}</h1>
              <span className={`badge ${STATUT[cmd.statut]?.classes}`}>{STATUT[cmd.statut]?.label}</span>
              {delai && <span className={`badge ${delai.classes}`}>{delai.label}</span>}
              {cmd.priorite !== 'normale' && <span className={`badge ${cmd.priorite === 'urgente' ? 'bg-danger/15 text-danger' : 'bg-warn/15 text-warn'}`}>Priorité {PRIORITES[cmd.priorite].toLowerCase()}</span>}
            </div>
            <p className="mt-2 text-lg">Pour <Link href={`/clients/${cmd.client.id}`} className="font-semibold text-gold hover:underline">{cmd.client.prenom} {cmd.client.nom}</Link></p>
            {payeur && <p className="text-sm text-muted">Payeur : <Link href={`/clients/${payeur.id}`} className="hover:underline">{payeur.prenom} {payeur.nom}</Link></p>}
          </div>
          <Link href={`/commandes/${cmd.id}/modifier`} className="btn btn-secondary"><Pencil size={16} />Modifier</Link>
        </div>

        {cmd.statut !== 'annulee' && (
          <ol className="mt-7 flex items-center" aria-label="Avancement de la commande">
            {PARCOURS.map((s, i) => (
              <li key={s} className="flex flex-1 items-center last:flex-none">
                <span title={STATUT[s].label} className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i < indexParcours || cmd.statut === 'livree' ? 'bg-success text-white' : i === indexParcours ? 'bg-gold-bright text-night ring-4 ring-gold-bright/25' : 'bg-surface2 text-muted'}`}>{i < indexParcours || cmd.statut === 'livree' ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                {i < PARCOURS.length - 1 && <span className={`mx-1 h-0.5 flex-1 rounded ${i < indexParcours || cmd.statut === 'livree' ? 'bg-success' : 'bg-line'}`} />}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          {!cloturee && suivant && (
            <form action={changerStatutCommande}>
              <input type="hidden" name="id" value={cmd.id} /><input type="hidden" name="statut" value={suivant} />
              <button className="btn btn-primary w-full sm:w-auto">Passer à « {STATUT[suivant].court} »<ArrowRight size={17} /></button>
            </form>
          )}
          <div className="sm:ml-auto sm:w-72"><StatutSelect action={changerStatutCommande} id={cmd.id} valeur={cmd.statut} /></div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-xl font-bold">Vêtements</h2>
            <ul className="mt-4 divide-y divide-line">
              {vetements.map((v) => (
                <li key={v.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{v.libelle || TYPES_VETEMENT[v.type]}</p>{v.libelle && <p className="text-sm text-muted">{TYPES_VETEMENT[v.type]}</p>}</div>
                  <div className="sm:w-64"><StatutSelect action={changerStatutVetement} id={v.id} commandeId={cmd.id} valeur={v.statut} /></div>
                </li>
              ))}
            </ul>
            {vetements.length > 1 && <p className="mt-3 text-xs text-muted">Changer le statut de la commande met à jour tous les vêtements. Vous pouvez ensuite ajuster chaque vêtement séparément.</p>}
          </section>

          <section className="card p-6">
            <h2 className="text-xl font-bold">Tissus et modèles</h2>
            {tissus.length > 0 && <><h3 className="mb-3 mt-5 text-sm font-semibold text-muted">Tissus</h3><ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">{tissus.map((e) => <Carte key={e.id} e={e} />)}</ul></>}
            {modeles.length > 0 && <><h3 className="mb-3 mt-6 text-sm font-semibold text-muted">Modèles souhaités</h3><ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">{modeles.map((e) => <Carte key={e.id} e={e} />)}</ul></>}
            {elements.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Photographiez le tissu et le modèle : ils resteront rattachés à cette commande, pour ne plus jamais confondre un pagne.</p>}
            {!cloturee && <div className="mt-6"><ElementUploader commandeId={cmd.id} atelierId={membre.atelier.id} /></div>}
          </section>

          {cmd.observations && <section className="card p-6"><h2 className="text-xl font-bold">Observations</h2><p className="mt-3 whitespace-pre-line text-muted">{cmd.observations}</p></section>}
        </div>

        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-xl font-bold">Dates et prix</h2>
            <dl className="mt-4 space-y-3 text-[15px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">Réception</dt><dd className="font-medium">{dateLongue(cmd.date_reception)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Essayage</dt><dd className="font-medium">{dateLongue(cmd.date_essayage)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Livraison prévue</dt><dd className="font-semibold">{dateLongue(cmd.date_livraison_prevue)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-line pt-3"><dt className="text-muted">Prix total</dt><dd className="font-display text-lg font-bold">{fmtFcfa(cmd.prix_total)}</dd></div>
            </dl>
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-surface2 p-3 text-sm text-muted"><Wallet size={16} className="shrink-0" />Avances et solde : bientôt disponibles.</p>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Ruler size={20} className="text-gold" />Mesures</h2>
            {fiche ? <p className="mt-3 text-sm text-muted">Dernières mesures prises le {dateLongue(fiche.prise_le)}.</p> : <p className="mt-3 text-sm text-muted">Aucune mesure enregistrée pour {cmd.client.prenom}.</p>}
            <Link href={fiche ? `/clients/${cmd.client.id}/mesures` : `/clients/${cmd.client.id}/mesures/nouvelle`} className="btn btn-secondary mt-4 py-2">{fiche ? 'Consulter les mesures' : 'Prendre les mesures'}</Link>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Clock size={20} className="text-gold" />Historique</h2>
            <ul className="mt-4 space-y-4">
              {(journal ?? []).map((j: any) => (
                <li key={j.id} className="border-l-2 border-line pl-4 text-sm">
                  <p className="font-medium">{LIBELLES_JOURNAL(j.type, j.ancien, j.nouveau, STATUT)}</p>
                  <p className="text-xs text-muted">{new Date(j.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{j.auteur?.nom_complet ? ` · ${j.auteur.nom_complet}` : ''}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
