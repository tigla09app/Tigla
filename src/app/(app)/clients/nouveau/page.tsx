import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ClientForm } from '@/components/ClientForm';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';

export const metadata: Metadata = { title: 'Nouveau client' };

export default async function Page({ searchParams }: { searchParams: { principal?: string } }) {
  const { supabase } = await getContexte();
  let principal: { id: string; nom: string; prenom: string; adresse: string | null } | null = null;

  if (searchParams.principal && estUuid(searchParams.principal)) {
    const { data } = await supabase.from('clients').select('id, nom, prenom, adresse, client_principal_id').eq('id', searchParams.principal).maybeSingle();
    if (data) {
      if (data.client_principal_id) {
        const { data: p } = await supabase.from('clients').select('id, nom, prenom, adresse').eq('id', data.client_principal_id).maybeSingle();
        principal = p;
      } else principal = data;
    }
  }
  const retour = principal ? `/clients/${principal.id}` : '/clients';

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={retour} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour</Link>
      <h1 className="text-3xl font-bold md:text-4xl">{principal ? 'Ajouter un proche' : 'Nouveau client'}</h1>
      <p className="mb-8 mt-2 text-muted">{principal ? 'Ce proche aura ses propres mesures et ses propres commandes.' : 'Nom, prénom et téléphone suffisent pour commencer.'}</p>
      <div className="card p-5 sm:p-7"><ClientForm principal={principal} annuler={retour} /></div>
    </div>
  );
}
