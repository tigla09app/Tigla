import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CommandeForm } from '@/components/CommandeForm';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { aujourdhui } from '@/lib/commandes';

export const metadata: Metadata = { title: 'Modifier la commande' };

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase } = await getContexte();
  const { data: c } = await supabase.from('commandes')
    .select('id, reference, date_reception, date_essayage, date_livraison_prevue, prix_total, priorite, observations, client:clients(id, prenom, nom, telephone), vetements(id, type, libelle, complexite, temps_estime_heures)')
    .eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const initial = { ...(c as any), client: (c as any).client, vetements: ((c as any).vetements ?? []).map((v: any) => ({ id: v.id, type: v.type, libelle: v.libelle ?? '', complexite: v.complexite ?? 'moyenne', heures: v.temps_estime_heures ? String(v.temps_estime_heures).replace('.', ',') : '' })) };
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/commandes/${c.id}`} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour à la commande</Link>
      <h1 className="text-3xl font-bold md:text-4xl">Modifier {c.reference}</h1>
      <div className="card mt-8 p-5 sm:p-7"><CommandeForm initial={initial} aujourdhui={aujourdhui()} annuler={`/commandes/${c.id}`} /></div>
    </div>
  );
}
