import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CommandeForm } from '@/components/CommandeForm';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';
import { aujourdhui } from '@/lib/commandes';

export const metadata: Metadata = { title: 'Nouvelle commande' };

export default async function Page({ searchParams }: { searchParams: { client?: string } }) {
  const { supabase } = await getContexte();
  let client = null;
  if (searchParams.client && estUuid(searchParams.client)) {
    const { data } = await supabase.from('clients').select('id, prenom, nom, telephone, client_principal_id').eq('id', searchParams.client).maybeSingle();
    client = data;
  }
  const retour = client ? `/clients/${client.id}` : '/commandes';
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={retour} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour</Link>
      <h1 className="text-3xl font-bold md:text-4xl">Nouvelle commande</h1>
      <p className="mb-8 mt-2 text-muted">Les photos du tissu et du modèle s’ajoutent juste après la création.</p>
      <div className="card p-5 sm:p-7"><CommandeForm client={client} aujourdhui={aujourdhui()} annuler={retour} /></div>
    </div>
  );
}
