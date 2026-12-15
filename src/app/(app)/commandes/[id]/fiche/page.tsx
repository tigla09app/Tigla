import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { dateLongue, fmtFcfa, MODES_PAIEMENT, ORIGINES, PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { CHAMPS, fmt, MODELES, ORDRE } from '@/lib/mesures';
import { COMPLEXITES } from '@/lib/charge';
import { STATUT } from '@/lib/statuts';
import { urlAvatar } from '@/lib/medias';
import { Avatar } from '@/components/Avatar';
import { DocumentActions } from '@/components/DocumentActions';
import type { BlocPdf, DocPdf } from '@/lib/pdf';

export const metadata: Metadata = { title: 'Fiche de commande' };

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase, membre } = await getContexte();
  if (!membre) return null;
  const { data: c } = await supabase.from('commandes')
    .select('*, client:clients(id, prenom, nom, telephone, client_principal_id), vetements(type, libelle, complexite, temps_estime_heures, cree_le), commande_elements(type, chemin, couleur, description, quantite, origine, cree_le)')
    .eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const cmd: any = c;
  const [{ data: payeur }, { data: fiche }, { data: paiements }] = await Promise.all([
    cmd.client.client_principal_id ? supabase.from('clients').select('prenom, nom, telephone').eq('id', cmd.client.client_principal_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('fiches_mesures').select('modele, mesures, champs_perso, prise_le').eq('client_id', cmd.client.id).order('prise_le', { ascending: false }).order('cree_le', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('paiements').select('montant, mode, paye_le, numero_recu').eq('commande_id', cmd.id).is('annule_le', null).order('paye_le'),
  ]);
  const elements: any[] = (cmd.commande_elements ?? []).sort((a: any, b: any) => a.cree_le.localeCompare(b.cree_le));
  const chemins = elements.map((e) => e.chemin).filter(Boolean) as string[];
  const urls: Record<string, string> = {};
  if (chemins.length) {
    const { data: s } = await supabase.storage.from('medias').createSignedUrls(chemins, 3600);
    (s ?? []).forEach((x: any) => { if (x.signedUrl && x.path) urls[x.path] = x.signedUrl; });
  }
  const vetements: any[] = (cmd.vetements ?? []).sort((a: any, b: any) => a.cree_le.localeCompare(b.cree_le));
  const totalPaye = (paiements ?? []).reduce((t: number, p: any) => t + Number(p.montant), 0);
  const solde = Number(cmd.prix_total) - totalPaye;
  const a = membre.atelier;
  const mesures = fiche ? [...ORDRE.filter((k) => (fiche.mesures as any)[k] !== undefined).map((k) => [CHAMPS[k], (fiche.mesures as any)[k]] as [string, number]), ...((fiche.champs_perso as any[]) ?? []).map((x) => [x.label, x.valeur] as [string, number])] : [];
  const tissus = elements.filter((e) => e.type === 'tissu'), modeles = elements.filter((e) => e.type === 'modele');
  const Photo = ({ e }: { e: any }) => (
    <li className="break-inside-avoid">
      {e.chemin && urls[e.chemin] ? <img src={urls[e.chemin]} alt="" className="aspect-square w-full rounded-lg border border-[#dfe0ea] object-cover" /> : <div className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-[#c9cbe0] text-xs text-[#666b8a]">Sans photo</div>}
      <p className="mt-1.5 text-xs leading-snug">{[e.couleur, e.quantite, e.origine && ORIGINES[e.origine]].filter(Boolean).join(' · ')}{e.description ? <span className="block text-[#666b8a]">{e.description}</span> : null}</p>
    </li>
  );

  const blocs: BlocPdf[] = [
    { t: 'paires', colonnes: 2, lignes: [
      ['Client', `${cmd.client.prenom} ${cmd.client.nom}`], ['Téléphone', cmd.client.telephone ?? '-'],
      ['Payeur', payeur ? `${payeur.prenom} ${payeur.nom}` : 'Le client lui-même'], ['Statut', STATUT[cmd.statut]?.label ?? cmd.statut],
      ['Reçue le', dateLongue(cmd.date_reception)], ['Date promise', dateLongue(cmd.date_livraison_prevue)],
      ...(cmd.date_essayage ? [['Essayage', dateLongue(cmd.date_essayage)] as [string, string]] : []),
      ...(cmd.priorite !== 'normale' ? [['Priorité', PRIORITES[cmd.priorite]] as [string, string]] : []),
    ] },
    { t: 'titre', texte: 'Vêtements' },
    { t: 'liste', lignes: vetements.map((v) => ({ gauche: v.libelle || TYPES_VETEMENT[v.type], droite: `${COMPLEXITES[v.complexite]}${v.temps_estime_heures ? ` · ${String(v.temps_estime_heures).replace('.', ',')} h` : ''}`, sous: v.libelle ? TYPES_VETEMENT[v.type] : undefined })) },
    ...(tissus.length ? [{ t: 'titre' as const, texte: 'Tissus' }, { t: 'images' as const, items: tissus.map((e) => ({ url: e.chemin ? urls[e.chemin] ?? null : null, legende: [e.couleur, e.quantite, e.origine && ORIGINES[e.origine], e.description].filter(Boolean).join(' · ') })) }] : []),
    ...(modeles.length ? [{ t: 'titre' as const, texte: 'Modèles souhaités' }, { t: 'images' as const, items: modeles.map((e) => ({ url: e.chemin ? urls[e.chemin] ?? null : null, legende: e.description ?? '' })) }] : []),
    ...(mesures.length ? [{ t: 'titre' as const, texte: `Mesures (prises le ${dateLongue(fiche!.prise_le)}, en cm)` }, { t: 'paires' as const, colonnes: 3 as const, lignes: mesures.map(([l, v]) => [l, fmt(v)] as [string, string]) }] : []),
    { t: 'titre', texte: 'Prix et paiements' },
    { t: 'total', lignes: [
      { label: 'Prix total', valeur: fmtFcfa(cmd.prix_total) },
      ...(paiements ?? []).map((x: any) => ({ label: `${dateLongue(x.paye_le)} · ${MODES_PAIEMENT[x.mode]}`, valeur: fmtFcfa(x.montant) })),
      { label: 'Total payé', valeur: fmtFcfa(totalPaye) },
      { label: 'Reste à payer', valeur: cmd.prix_total > 0 && solde === 0 ? 'Soldé' : fmtFcfa(solde), fort: true },
    ] },
    ...(cmd.observations ? [{ t: 'titre' as const, texte: 'Observations' }, { t: 'texte' as const, texte: cmd.observations }] : []),
    { t: 'signatures', gauche: 'Signature du client', droite: 'Signature de l’atelier' },
  ];
  const doc: DocPdf = { fichier: `Commande-${cmd.reference}`, titreDoc: 'FICHE DE COMMANDE', reference: cmd.reference, date: `Reçue le ${dateLongue(cmd.date_reception)}`, atelier: { nom: a.nom, contact: [a.ville, a.telephone].filter(Boolean).join(' · '), logoUrl: urlAvatar(a.logo_path) }, blocs };
  const message = `Bonjour ${cmd.client.prenom}, voici la fiche de votre commande ${cmd.reference} chez ${a.nom}. Livraison prévue le ${dateLongue(cmd.date_livraison_prevue)}.`;

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/commandes/${params.id}`} className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour à la commande</Link>
      </div>
      <div className="no-print mb-6"><DocumentActions doc={doc} telephone={cmd.client.telephone} message={message} /></div>
      <article className="recu mx-auto max-w-3xl rounded-2xl border border-line bg-white p-6 text-[#141838] shadow-soft sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dfe0ea] pb-5">
          <div className="flex items-center gap-3.5"><Avatar url={urlAvatar(a.logo_path)} nom={a.nom} size={56} forme="carre" /><div><p className="font-display text-xl font-bold">{a.nom}</p><p className="text-sm text-[#666b8a]">{[a.ville, a.telephone].filter(Boolean).join(' · ')}</p></div></div>
          <div className="text-right"><p className="font-display text-xl font-bold">FICHE DE COMMANDE</p><p className="text-lg font-bold">{cmd.reference}</p><p className="text-sm text-[#666b8a]">{STATUT[cmd.statut]?.label}{cmd.priorite !== 'normale' ? ` · Priorité ${PRIORITES[cmd.priorite].toLowerCase()}` : ''}</p></div>
        </header>

        <section className="grid gap-5 py-5 sm:grid-cols-2">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-[#666b8a]">Client</p><p className="mt-1 text-lg font-semibold">{cmd.client.prenom} {cmd.client.nom}</p>{cmd.client.telephone && <p className="text-sm text-[#666b8a]">{cmd.client.telephone}</p>}{payeur && <p className="text-sm text-[#666b8a]">Payeur : {payeur.prenom} {payeur.nom}{payeur.telephone ? ` · ${payeur.telephone}` : ''}</p>}</div>
          <dl className="space-y-1 text-sm"><div className="flex justify-between gap-3"><dt className="text-[#666b8a]">Reçue le</dt><dd>{dateLongue(cmd.date_reception)}</dd></div>{cmd.date_essayage && <div className="flex justify-between gap-3"><dt className="text-[#666b8a]">Essayage</dt><dd>{dateLongue(cmd.date_essayage)}</dd></div>}<div className="flex justify-between gap-3"><dt className="font-semibold">Date promise</dt><dd className="font-bold">{dateLongue(cmd.date_livraison_prevue)}</dd></div></dl>
        </section>

        <section className="break-inside-avoid border-t border-[#dfe0ea] py-5">
          <h2 className="mb-3 font-display text-lg font-bold">Vêtements</h2>
          <ul className="space-y-1.5 text-[15px]">{vetements.map((v, i) => <li key={i} className="flex justify-between gap-3"><span>{v.libelle || TYPES_VETEMENT[v.type]}{v.libelle ? <span className="text-[#666b8a]"> · {TYPES_VETEMENT[v.type]}</span> : null}</span><span className="text-[#666b8a]">{COMPLEXITES[v.complexite]}{v.temps_estime_heures ? ` · ${String(v.temps_estime_heures).replace('.', ',')} h` : ''}</span></li>)}</ul>
        </section>

        {(tissus.length > 0 || modeles.length > 0) && (
          <section className="border-t border-[#dfe0ea] py-5">
            {tissus.length > 0 && <><h2 className="mb-3 font-display text-lg font-bold">Tissus</h2><ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">{tissus.map((e, i) => <Photo key={i} e={e} />)}</ul></>}
            {modeles.length > 0 && <><h2 className="mb-3 mt-5 font-display text-lg font-bold">Modèles souhaités</h2><ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">{modeles.map((e, i) => <Photo key={i} e={e} />)}</ul></>}
          </section>
        )}

        {mesures.length > 0 && (
          <section className="break-inside-avoid border-t border-[#dfe0ea] py-5">
            <h2 className="mb-1 font-display text-lg font-bold">Mesures</h2>
            <p className="mb-3 text-xs text-[#666b8a]">Prises le {dateLongue(fiche!.prise_le)} · {MODELES[fiche!.modele]?.label} · en centimètres</p>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-sm sm:grid-cols-3">{mesures.map(([l, v]) => <div key={l} className="flex justify-between gap-2 border-b border-dotted border-[#c9cbe0] pb-1"><dt className="text-[#666b8a]">{l}</dt><dd className="font-semibold">{fmt(v)}</dd></div>)}</dl>
          </section>
        )}

        <section className="break-inside-avoid border-t border-[#dfe0ea] py-5">
          <h2 className="mb-3 font-display text-lg font-bold">Prix et paiements</h2>
          <dl className="space-y-1.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-[#666b8a]">Prix total</dt><dd className="font-semibold">{fmtFcfa(cmd.prix_total)}</dd></div>
            {(paiements ?? []).map((p: any) => <div key={p.numero_recu} className="flex justify-between text-sm"><dt className="text-[#666b8a]">{dateLongue(p.paye_le)} · {MODES_PAIEMENT[p.mode]}</dt><dd>{fmtFcfa(p.montant)}</dd></div>)}
            <div className="flex justify-between"><dt className="text-[#666b8a]">Total payé</dt><dd className="font-semibold">{fmtFcfa(totalPaye)}</dd></div>
            <div className="flex justify-between border-t border-[#dfe0ea] pt-2 text-base"><dt className="font-semibold">Reste à payer</dt><dd className="font-display font-bold">{cmd.prix_total > 0 && solde === 0 ? 'Soldé' : fmtFcfa(solde)}</dd></div>
          </dl>
        </section>

        {cmd.observations && <section className="break-inside-avoid border-t border-[#dfe0ea] py-5"><h2 className="mb-2 font-display text-lg font-bold">Observations</h2><p className="whitespace-pre-line text-sm">{cmd.observations}</p></section>}
        <footer className="mt-8 grid grid-cols-2 gap-8 text-center text-xs text-[#666b8a]"><div className="border-t border-[#c9cbe0] pt-2">Signature du client</div><div className="border-t border-[#c9cbe0] pt-2">Signature de l’atelier</div></footer>
      </article>
    </>
  );
}
