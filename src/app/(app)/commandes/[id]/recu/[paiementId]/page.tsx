import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { dateLongue, fmtFcfa, MODES_PAIEMENT, NATURES_PAIEMENT, TYPES_VETEMENT } from '@/lib/commandes';
import { urlAvatar } from '@/lib/medias';
import { Avatar } from '@/components/Avatar';
import { DocumentActions } from '@/components/DocumentActions';
import type { DocPdf } from '@/lib/pdf';

export const metadata: Metadata = { title: 'Reçu de paiement' };

export default async function Page({ params }: { params: { id: string; paiementId: string } }) {
  if (!estUuid(params.id) || !estUuid(params.paiementId)) notFound();
  const { supabase, membre } = await getContexte();
  if (!membre) return null;

  const { data: p } = await supabase.from('paiements').select('*').eq('id', params.paiementId).eq('commande_id', params.id).maybeSingle();
  if (!p) notFound();
  const [{ data: c }, { data: tous }] = await Promise.all([
    supabase.from('commandes').select('reference, prix_total, client:clients(prenom, nom, telephone, client_principal_id), vetements(type, libelle)').eq('id', params.id).maybeSingle(),
    supabase.from('paiements').select('montant, cree_le').eq('commande_id', params.id).is('annule_le', null).lte('cree_le', p.cree_le),
  ]);
  if (!c) notFound();
  const cmd: any = c;
  const payeAJour = (tous ?? []).reduce((t: number, x: any) => t + Number(x.montant), 0);
  const reste = Number(cmd.prix_total) - payeAJour;
  const a = membre.atelier;

  const clientNom = `${cmd.client.prenom} ${cmd.client.nom}`;
  const vetementsTxt = (cmd.vetements ?? []).map((v: any) => v.libelle || TYPES_VETEMENT[v.type]).join(', ') || '-';
  const doc: DocPdf = {
    fichier: `Recu-${p.numero_recu}`, titreDoc: 'REÇU', reference: p.numero_recu, date: dateLongue(p.paye_le),
    filigrane: p.annule_le ? 'ANNULÉ' : undefined,
    atelier: { nom: a.nom, contact: [a.ville, a.telephone].filter(Boolean).join(' · '), logoUrl: urlAvatar(a.logo_path) },
    blocs: [
      { t: 'paires', colonnes: 2, lignes: [['Reçu de', clientNom], ['Téléphone', cmd.client.telephone ?? '-'], ['Commande', cmd.reference], ['Vêtements', vetementsTxt]] },
      { t: 'montant', legende: `${NATURES_PAIEMENT[p.nature]} · ${MODES_PAIEMENT[p.mode]}${p.reference_transaction ? ` · Transaction ${p.reference_transaction}` : ''}`, valeur: fmtFcfa(p.montant) },
      { t: 'total', lignes: [{ label: 'Prix total de la confection', valeur: fmtFcfa(cmd.prix_total) }, { label: 'Total payé à ce jour', valeur: fmtFcfa(payeAJour) }, { label: 'Reste à payer', valeur: reste === 0 ? 'Soldé' : fmtFcfa(reste), fort: true }] },
      ...(p.note ? [{ t: 'texte' as const, texte: `Note : ${p.note}` }] : []),
      ...(p.annule_le ? [{ t: 'texte' as const, texte: `Paiement annulé le ${dateLongue(p.annule_le.slice(0, 10))} : ${p.annule_motif}` }] : []),
      { t: 'signatures', gauche: 'Signature du client', droite: 'Cachet et signature de l’atelier' },
    ],
  };
  const message = `Bonjour ${cmd.client.prenom}, voici votre reçu ${p.numero_recu} de ${a.nom} : ${fmtFcfa(p.montant)} reçus. Merci de votre confiance !`;

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/commandes/${params.id}#paiement`} className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour à la commande</Link>
      </div>
      <div className="no-print mb-6"><DocumentActions doc={doc} telephone={cmd.client.telephone} message={message} /></div>

      <article className="recu relative mx-auto max-w-2xl overflow-hidden rounded-2xl border border-line bg-white p-6 text-[#141838] shadow-soft sm:p-10">
        {p.annule_le && <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden><span className="-rotate-12 rounded-xl border-4 border-red-500/40 px-6 py-2 font-display text-5xl font-bold uppercase text-red-500/30">Annulé</span></div>}

        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dfe0ea] pb-6">
          <div className="flex items-center gap-3.5">
            <Avatar url={urlAvatar(a.logo_path)} nom={a.nom} size={56} forme="carre" />
            <div><p className="font-display text-xl font-bold">{a.nom}</p><p className="text-sm text-[#666b8a]">{[a.ville, a.telephone].filter(Boolean).join(' · ')}</p></div>
          </div>
          <div className="text-right"><p className="font-display text-2xl font-bold">REÇU</p><p className="text-sm font-semibold">{p.numero_recu}</p><p className="text-sm text-[#666b8a]">{dateLongue(p.paye_le)}</p></div>
        </header>

        <section className="grid gap-5 py-6 sm:grid-cols-2">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-[#666b8a]">Reçu de</p><p className="mt-1 text-lg font-semibold">{cmd.client.prenom} {cmd.client.nom}</p>{cmd.client.telephone && <p className="text-sm text-[#666b8a]">{cmd.client.telephone}</p>}</div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-[#666b8a]">Commande {cmd.reference}</p><p className="mt-1 text-sm">{(cmd.vetements ?? []).map((v: any) => v.libelle || TYPES_VETEMENT[v.type]).join(', ') || '—'}</p></div>
        </section>

        <section className="rounded-xl bg-[#f4f3ef] p-5 text-center">
          <p className="text-sm text-[#666b8a]">{NATURES_PAIEMENT[p.nature]} · {MODES_PAIEMENT[p.mode]}{p.reference_transaction ? ` · Transaction ${p.reference_transaction}` : ''}</p>
          <p className="mt-1 font-display text-4xl font-bold">{fmtFcfa(p.montant)}</p>
        </section>

        <dl className="mt-6 space-y-2.5 text-[15px]">
          <div className="flex justify-between"><dt className="text-[#666b8a]">Prix total de la confection</dt><dd className="font-medium">{fmtFcfa(cmd.prix_total)}</dd></div>
          <div className="flex justify-between"><dt className="text-[#666b8a]">Total payé à ce jour</dt><dd className="font-medium">{fmtFcfa(payeAJour)}</dd></div>
          <div className="flex justify-between border-t border-[#dfe0ea] pt-2.5 text-base"><dt className="font-semibold">Reste à payer</dt><dd className="font-display font-bold">{reste === 0 ? 'Soldé' : fmtFcfa(reste)}</dd></div>
        </dl>
        {p.note && <p className="mt-5 text-sm text-[#666b8a]">Note : {p.note}</p>}
        {p.annule_le && <p className="mt-5 text-sm font-semibold text-red-600">Paiement annulé le {dateLongue(p.annule_le.slice(0, 10))} · {p.annule_motif}</p>}

        <footer className="mt-12 grid grid-cols-2 gap-8 text-center text-xs text-[#666b8a]">
          <div className="border-t border-[#c9cbe0] pt-2">Signature du client</div>
          <div className="border-t border-[#c9cbe0] pt-2">Cachet et signature de l’atelier</div>
        </footer>
        <p className="mt-8 text-center text-sm text-[#666b8a]">Merci de votre confiance.</p>
      </article>
    </>
  );
}
