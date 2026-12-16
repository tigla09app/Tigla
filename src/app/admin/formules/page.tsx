import type { Metadata } from 'next';
import { getAdmin } from '@/lib/admin';
import { actionFormule } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';
import { FONCTIONNALITES } from '@/lib/abonnement';

export const metadata: Metadata = { title: 'Formules' };

const Champ = ({ nom, label, valeur, aide }: { nom: string; label: string; valeur: number | null; aide?: string }) => (
  <div><label className="label" htmlFor={nom}>{label}</label><input id={nom} name={nom} inputMode="numeric" defaultValue={valeur ?? ''} className="input" placeholder={aide} /></div>
);

export default async function Page() {
  const { supabase, estSuper } = await getAdmin();
  const { data } = await supabase.from('formules').select('*').order('ordre');
  const formules: any[] = data ?? [];
  if (!estSuper) return <><h1 className="text-3xl font-bold">Formules</h1><p className="card mt-6 p-6 text-muted">Cette page est réservée aux administrateurs.</p></>;
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Formules</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Tarifs en FCFA, limites d’utilisation et fonctionnalités de chaque formule. Un champ de prix vide s’affiche « Tarif bientôt communiqué » ; une limite vide signifie « illimité ». Les changements s’appliquent tout de suite à tous les ateliers.</p>
      <div className="space-y-6">
        {formules.map((f) => (
          <section key={f.code} className="card p-6">
            <h2 className="text-2xl font-bold">{f.nom}</h2>
            <ActionForm action={actionFormule} className="mt-4 space-y-5" confirmation={{ titre: `Enregistrer la formule ${f.nom} ?`, message: 'Les nouveaux tarifs et limites s’appliquent immédiatement à tous les ateliers concernés.', confirmer: 'Enregistrer', ton: 'normal' }}>
              <input type="hidden" name="code" value={f.code} />
              <div className="grid gap-4 sm:grid-cols-3"><Champ nom="prix_mensuel" label="Prix mensuel" valeur={f.prix_mensuel} aide="Ex. 7000" /><Champ nom="prix_trimestriel" label="Prix trimestriel" valeur={f.prix_trimestriel} /><Champ nom="prix_annuel" label="Prix annuel" valeur={f.prix_annuel} /></div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Champ nom="max_clients" label="Clients actifs" valeur={f.max_clients} aide="Illimité" /><Champ nom="max_commandes_mois" label="Commandes par mois" valeur={f.max_commandes_mois} aide="Illimité" /><Champ nom="max_photos" label="Photos" valeur={f.max_photos} aide="Illimité" /><Champ nom="max_utilisateurs" label="Utilisateurs" valeur={f.max_utilisateurs} aide="Illimité" /></div>
              <fieldset><legend className="label">Fonctionnalités incluses</legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">{Object.entries(FONCTIONNALITES).map(([k, l]) => <label key={k} className="flex items-center gap-2.5 text-sm"><input type="checkbox" name={k} defaultChecked={!!f.fonctionnalites?.[k]} className="h-4 w-4 accent-[#d9a94d]" />{l}</label>)}</div>
              </fieldset>
              <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="actif" defaultChecked={f.actif} className="h-4 w-4 accent-[#d9a94d]" />Formule proposée aux utilisateurs</label>
              <SubmitButton className="btn btn-night">Enregistrer {f.nom}</SubmitButton>
            </ActionForm>
          </section>
        ))}
      </div>
    </>
  );
}
