import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { dateLongue } from '@/lib/commandes';
import { CHAMPS, fmt, MODELES, ORDRE } from '@/lib/mesures';
import { urlAvatar } from '@/lib/medias';
import { Avatar } from '@/components/Avatar';
import { DocumentActions } from '@/components/DocumentActions';
import type { DocPdf } from '@/lib/pdf';

export const metadata: Metadata = { title: 'Fiche de mesures' };

export default async function Page({ params }: { params: { id: string; ficheId: string } }) {
  if (!estUuid(params.id) || !estUuid(params.ficheId)) notFound();
  const { supabase, membre } = await getContexte();
  if (!membre) return null;
  const [{ data: c }, { data: f }] = await Promise.all([
    supabase.from('clients').select('prenom, nom, telephone, categorie').eq('id', params.id).maybeSingle(),
    supabase.from('fiches_mesures').select('modele, mesures, champs_perso, prise_le, note').eq('id', params.ficheId).eq('client_id', params.id).maybeSingle(),
  ]);
  if (!c || !f) notFound();
  const a = membre.atelier;
  const lignes: [string, number][] = [...ORDRE.filter((k) => (f.mesures as any)[k] !== undefined).map((k) => [CHAMPS[k], (f.mesures as any)[k]] as [string, number]), ...((f.champs_perso as any[]) ?? []).map((x) => [x.label, x.valeur] as [string, number])];

  const doc: DocPdf = {
    fichier: `Mesures-${c.prenom}-${c.nom}-${f.prise_le}`.replace(/\s+/g, '-'), titreDoc: 'FICHE DE MESURES', date: dateLongue(f.prise_le),
    atelier: { nom: a.nom, contact: [a.ville, a.telephone].filter(Boolean).join(' · '), logoUrl: urlAvatar(a.logo_path) },
    blocs: [
      { t: 'paires', colonnes: 2, lignes: [['Client', `${c.prenom} ${c.nom}`], ['Téléphone', c.telephone ?? '-'], ['Modèle', MODELES[f.modele]?.label ?? f.modele], ['Prises le', dateLongue(f.prise_le)]] },
      { t: 'titre', texte: 'Mesures (en centimètres)' },
      { t: 'paires', colonnes: 3, lignes: lignes.map(([l, v]) => [l, fmt(v)] as [string, string]) },
      ...(f.note ? [{ t: 'texte' as const, texte: `Note : ${f.note}` }] : []),
      { t: 'signatures', gauche: 'Signature du client', droite: 'Signature de l’atelier' },
    ],
  };
  const message = `Bonjour ${c.prenom}, voici votre fiche de mesures du ${dateLongue(f.prise_le)} (${a.nom}).`;

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/clients/${params.id}/mesures`} className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour aux mesures</Link>
      </div>
      <div className="no-print mb-6"><DocumentActions doc={doc} telephone={c.telephone} message={message} /></div>
      <article className="recu mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 text-[#141838] shadow-soft sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dfe0ea] pb-5">
          <div className="flex items-center gap-3.5"><Avatar url={urlAvatar(a.logo_path)} nom={a.nom} size={52} forme="carre" /><div><p className="font-display text-lg font-bold">{a.nom}</p><p className="text-sm text-[#666b8a]">{[a.ville, a.telephone].filter(Boolean).join(' · ')}</p></div></div>
          <div className="text-right"><p className="font-display text-xl font-bold">FICHE DE MESURES</p><p className="text-sm text-[#666b8a]">{dateLongue(f.prise_le)}</p></div>
        </header>
        <section className="py-5"><p className="text-xs font-semibold uppercase tracking-wide text-[#666b8a]">Client</p><p className="mt-1 text-lg font-semibold">{c.prenom} {c.nom}</p><p className="text-sm text-[#666b8a]">{[c.telephone, MODELES[f.modele]?.label].filter(Boolean).join(' · ')}</p></section>
        <dl className="border-t border-[#dfe0ea] pt-4">
          {lignes.map(([l, v]) => <div key={l} className="flex justify-between gap-3 border-b border-dotted border-[#c9cbe0] py-2 text-[15px]"><dt className="text-[#666b8a]">{l}</dt><dd className="font-display font-bold">{fmt(v)} <span className="text-xs font-medium text-[#666b8a]">cm</span></dd></div>)}
        </dl>
        {f.note && <p className="mt-5 text-sm"><span className="font-semibold">Note : </span>{f.note}</p>}
        <footer className="mt-10 grid grid-cols-2 gap-8 text-center text-xs text-[#666b8a]"><div className="border-t border-[#c9cbe0] pt-2">Signature du client</div><div className="border-t border-[#c9cbe0] pt-2">Signature de l’atelier</div></footer>
      </article>
    </>
  );
}
