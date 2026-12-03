import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ClientForm } from '@/components/ClientForm';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';

export const metadata: Metadata = { title: 'Modifier le client' };

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase } = await getContexte();
  const { data: c } = await supabase.from('clients')
    .select('id, nom, prenom, telephone, adresse, observations, categorie, relation').eq('id', params.id).maybeSingle();
  if (!c) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/clients/${c.id}`} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour à la fiche</Link>
      <h1 className="text-3xl font-bold md:text-4xl">Modifier {c.prenom} {c.nom}</h1>
      <div className="card mt-8 p-5 sm:p-7"><ClientForm initial={c} annuler={`/clients/${c.id}`} /></div>
    </div>
  );
}
