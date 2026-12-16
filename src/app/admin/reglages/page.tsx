import type { Metadata } from 'next';
import { getAdmin } from '@/lib/admin';
import { actionReglages } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Réglages' };

export default async function Page() {
  const { supabase, estSuper } = await getAdmin();
  if (!estSuper) return <><h1 className="text-3xl font-bold">Réglages</h1><p className="card mt-6 p-6 text-muted">Cette page est réservée aux administrateurs.</p></>;
  const { data } = await supabase.from('parametres_plateforme').select('cle, valeur');
  const v: Record<string, string> = Object.fromEntries((data ?? []).map((r: any) => [r.cle, r.valeur ?? '']));
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Réglages</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Coordonnées du service client affichées aux utilisateurs dans la page « Aide et assistance ». Laissez un champ vide pour ne pas l’afficher.</p>
      <section className="card max-w-2xl p-6">
        <ActionForm action={actionReglages} className="space-y-5">
          <div><label className="label" htmlFor="contact_nom">Nom affiché</label><input id="contact_nom" name="contact_nom" defaultValue={v.contact_nom} maxLength={80} className="input" /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="contact_telephone">Téléphone</label><input id="contact_telephone" name="contact_telephone" type="tel" defaultValue={v.contact_telephone} className="input" placeholder="+226 ..." /></div>
            <div><label className="label" htmlFor="contact_whatsapp">WhatsApp</label><input id="contact_whatsapp" name="contact_whatsapp" type="tel" defaultValue={v.contact_whatsapp} className="input" placeholder="+226 ..." /></div>
          </div>
          <div><label className="label" htmlFor="contact_email">Email</label><input id="contact_email" name="contact_email" type="email" defaultValue={v.contact_email} className="input" /></div>
          <SubmitButton className="btn btn-night">Enregistrer</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}
