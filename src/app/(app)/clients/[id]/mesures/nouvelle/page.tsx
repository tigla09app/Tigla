import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { MesuresForm } from '@/components/MesuresForm';
import { getContexte } from '@/lib/session';
import { estUuid } from '@/lib/clients';

export const metadata: Metadata = { title: 'Prendre les mesures' };

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase } = await getContexte();
  const { data: c } = await supabase.from('clients').select('id, prenom, nom, categorie').eq('id', params.id).maybeSingle();
  if (!c) notFound();
  const { data: derniere } = await supabase.from('fiches_mesures').select('id, modele, mesures, champs_perso, prise_le, note')
    .eq('client_id', c.id).order('prise_le', { ascending: false }).order('cree_le', { ascending: false }).limit(1).maybeSingle();
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const retour = derniere ? `/clients/${c.id}/mesures` : `/clients/${c.id}`;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={retour} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Retour</Link>
      <h1 className="text-3xl font-bold md:text-4xl">Mesures de {c.prenom} {c.nom}</h1>
      <p className="mb-8 mt-2 text-muted">Toutes les mesures sont en centimètres. Seules les cases remplies sont enregistrées.</p>
      <div className="card p-5 sm:p-7"><MesuresForm client={c} derniere={derniere as any} aujourdhui={aujourdhui} annuler={retour} /></div>
    </div>
  );
}
