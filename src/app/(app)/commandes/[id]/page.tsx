import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Archive, ArchiveRestore, ArrowLeft, ArrowRight, Check, Clock, ExternalLink, Pencil, Printer, Receipt, Ruler, Trash2, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { archiverCommande, changerStatutCommande, changerStatutVetement, restaurerCommande, supprimerElement } from '@/app/actions/commandes';
import { annulerPaiement } from '@/app/actions/paiements';
import { PaiementForm } from '@/components/PaiementForm';
import { ConfirmForm } from '@/components/ConfirmForm';
import { Verrouille } from '@/components/Verrouille';
import { aujourdhui, dateLongue, etatDelai, fmtFcfa, LIBELLES_JOURNAL, MODES_PAIEMENT, NATURES_PAIEMENT, ORIGINES, PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { PARCOURS, STATUT, SUIVANT } from '@/lib/statuts';
import { COMPLEXITES } from '@/lib/charge';
import { StatutSelect } from '@/components/StatutSelect';
import { ElementUploader } from '@/components/ElementUploader';

export const metadata: Metadata = { title: 'Commande' };

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { nouvelle?: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase, membre, droits, permissions } = await getContexte();
  if (!membre) return null;
  const paiementsOuverts = droits.fonctionnalites.paiements !== false && permissions.paiements;
  const peutEcrireCmd = permissions.commandes_ecriture;
  const peutAvancer = permissions.avancement || peutEcrireCmd;

  const { data: c } = await supabase.from('commandes')
    .select('*, client:clients(id, prenom, nom, telephone, client_principal_id), vetements(id, type, libelle, statut, cree_le, complexite, temps_estime_heures), commande_elements(id, type, chemin, couleur, description, quantite, origine, cree_le)')
    .eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const cmd: any = c;

  const [{ data: journal }, { data: fiche }, { data: payeur }, { data: paiementsData }] = await Promise.all([
    supabase.from('commande_journal').select('id, type, ancien, nouveau, cree_le, auteur:profils(nom_complet)').eq('commande_id', cmd.id).order('cree_le', { ascending: false }).limit(30),
    supabase.from('fiches_mesures').select('id, prise_le').eq('client_id', cmd.client.id).order('prise_le', { ascending: false }).limit(1).maybeSingle(),
    cmd.client.client_principal_id ? supabase.from('clients').select('id, prenom, nom').eq('id', cmd.client.client_principal_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('paiements').select('id, numero_recu, montant, mode, nature, paye_le, reference_transaction, note, annule_le, annule_motif, cree_le').eq('commande_id', cmd.id).order('paye_le', { ascending: false }).order('cree_le', { ascending: false }),
  ]);
  const paiements: any[] = paiementsData ?? [];
  const totalPaye = paiements.filter((p) => !p.annule_le).reduce((t, p) => t + Number(p.montant), 0);
  const solde = Number(cmd.prix_total) - totalPaye;
  const peutAnnuler = membre.role === 'proprietaire' || membre.role === 'gestionnaire';
  const pourcent = cmd.prix_total > 0 ? Math.min(100, Math.round((totalPaye / Number(cmd.prix_total)) * 100)) : 0;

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
        {peutEcrireCmd && <ConfirmForm action={supprimerElement} titre="Supprimer cet élément ?" message="La photo et les informations de ce tissu ou de ce modèle seront définitivement supprimées." confirmer="Supprimer" className="pt-1"><input type="hidden" name="id" value={e.id} /><button className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-danger"><Trash2 size={13} />Supprimer</button></ConfirmForm>}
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
              {permissions.paiements && cmd.statut !== 'annulee' && cmd.prix_total > 0 && (solde === 0 ? <span className="badge bg-success/15 text-success">Soldée</span> : <span className="badge bg-warn/15 text-warn">Reste {fmtFcfa(solde)}</span>)}
              {cmd.archive_le && <span className="badge bg-surface2 text-muted">Archivée</span>}
              {cmd.priorite !== 'normale' && <span className={`badge ${cmd.priorite === 'urgente' ? 'bg-danger/15 text-danger' : 'bg-warn/15 text-warn'}`}>Priorité {PRIORITES[cmd.priorite].toLowerCase()}</span>}
            </div>
            <p className="mt-2 text-lg">Pour <Link href={`/clients/${cmd.client.id}`} className="font-semibold text-gold hover:underline">{cmd.client.prenom} {cmd.client.nom}</Link></p>
            {payeur && <p className="text-sm text-muted">Payeur : <Link href={`/clients/${payeur.id}`} className="hover:underline">{payeur.prenom} {payeur.nom}</Link></p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/commandes/${cmd.id}/fiche`} className="btn btn-secondary"><Printer size={16} />Fiche imprimable</Link>
            {peutEcrireCmd && <Link href={`/commandes/${cmd.id}/modifier`} className="btn btn-secondary"><Pencil size={16} />Modifier</Link>}
          </div>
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
          {peutAvancer && !cloturee && suivant && (
            <form action={changerStatutCommande}>
              <input type="hidden" name="id" value={cmd.id} /><input type="hidden" name="statut" value={suivant} />
              <button className="btn btn-primary w-full sm:w-auto">Passer à « {STATUT[suivant].court} »<ArrowRight size={17} /></button>
            </form>
          )}
          {peutAvancer && <div className="sm:ml-auto sm:w-72"><StatutSelect action={changerStatutCommande} id={cmd.id} valeur={cmd.statut} /></div>}
        </div>
        {cloturee && peutEcrireCmd && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl bg-surface2 p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted">{cmd.archive_le ? 'Cette commande est archivée : elle reste consultable et retrouvable par la recherche.' : 'Commande terminée : vous pouvez l’archiver pour alléger vos listes. Rien n’est supprimé.'}</span>
            {cmd.archive_le ? (
              <form action={restaurerCommande}><input type="hidden" name="id" value={cmd.id} /><button className="btn btn-secondary py-2"><ArchiveRestore size={16} />Restaurer</button></form>
            ) : (
              <ConfirmForm action={archiverCommande} titre="Archiver cette commande ?" message="Elle disparaît des listes courantes mais reste consultable dans « Archivées » et par la recherche. Les paiements et l’historique sont conservés." confirmer="Archiver" ton="normal"><input type="hidden" name="id" value={cmd.id} /><button className="btn btn-secondary py-2"><Archive size={16} />Archiver</button></ConfirmForm>
            )}
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-xl font-bold">Vêtements</h2>
            <ul className="mt-4 divide-y divide-line">
              {vetements.map((v) => (
                <li key={v.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{v.libelle || TYPES_VETEMENT[v.type]}</p><p className="text-sm text-muted">{v.libelle ? `${TYPES_VETEMENT[v.type]} · ` : ''}Complexité {COMPLEXITES[v.complexite]?.toLowerCase()}{v.temps_estime_heures ? ` · ${String(v.temps_estime_heures).replace('.', ',')} h` : ''}</p></div>
                  {peutAvancer ? <div className="sm:w-64"><StatutSelect action={changerStatutVetement} id={v.id} commandeId={cmd.id} valeur={v.statut} /></div> : <span className={`badge ${STATUT[v.statut]?.classes}`}>{STATUT[v.statut]?.court}</span>}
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
            {!cloturee && peutEcrireCmd && <div className="mt-6"><ElementUploader commandeId={cmd.id} atelierId={membre.atelier.id} /></div>}
          </section>

          {!paiementsOuverts ? (droits.fonctionnalites.paiements === false ? <Verrouille compact titre="Les paiements ne sont pas inclus dans votre formule" texte="Le suivi des avances, des soldes et des reçus fait partie de la formule Professionnelle et de la formule Atelier. Vos paiements déjà enregistrés sont conservés." /> : <Verrouille compact sansBouton titre="Accès aux paiements non autorisé" texte="Votre rôle ne donne pas accès aux paiements de cette commande. Demandez au responsable de l’atelier de vous l’accorder." />) : (<>
          <section id="paiement" className="card scroll-mt-24 p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Wallet size={20} className="text-gold" />Paiements</h2>
            {paiements.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {paiements.map((p) => (
                  <li key={p.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={`font-display text-lg font-bold ${p.annule_le ? 'text-muted line-through' : ''}`}>{fmtFcfa(p.montant)}</span>
                      <span className="badge bg-surface2 text-muted">{NATURES_PAIEMENT[p.nature]}</span>
                      <span className="text-sm text-muted">{MODES_PAIEMENT[p.mode]} · {dateLongue(p.paye_le)}</span>
                      {p.annule_le && <span className="badge bg-danger/15 text-danger">Annulé</span>}
                      <Link href={`/commandes/${cmd.id}/recu/${p.id}`} className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-gold hover:underline"><Receipt size={15} />{p.numero_recu}</Link>
                    </div>
                    {(p.reference_transaction || p.note) && <p className="mt-1 text-sm text-muted">{[p.reference_transaction && `Transaction ${p.reference_transaction}`, p.note].filter(Boolean).join(' · ')}</p>}
                    {p.annule_le && <p className="mt-1 text-sm text-danger">Motif d’annulation : {p.annule_motif}</p>}
                    {!p.annule_le && peutAnnuler && (
                      <details className="mt-2">
                        <summary className="cursor-pointer list-none text-xs font-medium text-muted hover:text-danger [&::-webkit-details-marker]:hidden">Annuler ce paiement…</summary>
                        <ConfirmForm action={annulerPaiement} titre="Annuler ce paiement ?" message="Le montant sera retiré du total payé et le solde augmentera. L’annulation reste visible dans l’historique." confirmer="Annuler le paiement" className="mt-2 flex flex-col gap-2 sm:flex-row">
                          <input type="hidden" name="id" value={p.id} />
                          <input name="motif" required minLength={3} maxLength={200} className="input py-2" placeholder="Motif de l’annulation (obligatoire)" />
                          <button className="btn btn-secondary py-2 text-danger">Annuler le paiement</button>
                        </ConfirmForm>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Aucun paiement reçu. Enregistrez l’avance du client dès la prise de commande.</p>}

            {cmd.statut === 'annulee' ? null : cmd.prix_total <= 0 ? (
              <p className="mt-5 rounded-xl bg-warn/10 p-3.5 text-sm text-warn">Renseignez d’abord le prix de la commande (bouton Modifier) pour pouvoir enregistrer des paiements.</p>
            ) : solde === 0 ? (
              <p className="mt-5 flex items-center gap-2 rounded-xl bg-success/10 p-3.5 text-sm font-medium text-success"><Check size={18} />Cette commande est entièrement réglée.</p>
            ) : (
              <div className="mt-6 border-t border-line pt-6"><h3 className="mb-4 font-display text-lg font-bold">Enregistrer un paiement</h3><PaiementForm commandeId={cmd.id} solde={solde} aujourdhui={aujourdhui()} /></div>
            )}
          </section>

          </>)}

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
            {permissions.paiements && cmd.prix_total > 0 && (
              <div className="mt-4">
                <div className="h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-gradient-to-r from-gold-bright to-success" style={{ width: `${pourcent}%` }} /></div>
                <div className="mt-2 flex justify-between text-sm"><span className="text-muted">Payé : <strong className="text-ink">{fmtFcfa(totalPaye)}</strong></span><span className={solde === 0 ? 'font-semibold text-success' : 'font-semibold text-warn'}>{solde === 0 ? 'Soldée' : `Reste ${fmtFcfa(solde)}`}</span></div>
              </div>
            )}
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
