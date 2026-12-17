import type { Metadata } from 'next';
import { getAdmin } from '@/lib/admin';
import { actionEquipeAjouter, actionEquipeRetirer } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Équipe' };

export default async function Page() {
  const { supabase, estSuper, user } = await getAdmin();
  const { data, error } = await supabase.rpc('admin_equipe');
  const equipe: any[] = (data as any[]) ?? [];
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Équipe d’administration</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Les personnes qui ont accès à cet espace. <strong className="text-ink">Administrateur</strong> : accès complet. <strong className="text-ink">Support</strong> : consultation des ateliers et réponse à l’assistance, sans pouvoir modifier abonnements, tarifs ou suspensions.</p>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      <ul className="card divide-y divide-line overflow-hidden">
        {equipe.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-5 py-4">
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.nom || m.email}{m.user_id === user.id ? ' (vous)' : ''}</span><span className="text-sm text-muted">{m.email}</span></span>
            <span className={`badge ${m.role === 'administrateur' ? 'bg-gold-bright/20 text-gold' : 'bg-surface2 text-muted'}`}>{m.role === 'administrateur' ? 'Administrateur' : 'Support'}</span>
            {estSuper && <ActionForm action={actionEquipeRetirer} confirmation={{ titre: 'Retirer cet accès ?', message: `${m.email} n’aura plus accès à l’espace d’administration.`, confirmer: 'Retirer l’accès' }}><input type="hidden" name="user" value={m.user_id} /><SubmitButton className="btn btn-ghost py-2 text-danger">Retirer</SubmitButton></ActionForm>}
          </li>
        ))}
      </ul>
      {estSuper && (
        <section className="card mt-6 p-6">
          <h2 className="text-xl font-bold">Ajouter une personne</h2>
          <p className="mt-1 text-sm text-muted">Elle doit d’abord créer un compte sur Tiigla avec cet email.</p>
          <ActionForm action={actionEquipeAjouter} reinitialiser className="mt-4 grid gap-3 sm:grid-cols-[1fr_11rem_auto]" confirmation={{ titre: 'Donner accès à l’administration ?', message: 'Cette personne pourra consulter l’espace d’administration selon le rôle choisi.', confirmer: 'Donner l’accès', ton: 'normal' }}>
            <input name="email" type="email" required className="input" placeholder="email@exemple.com" aria-label="Email" />
            <select name="role" className="input" defaultValue="support" aria-label="Rôle"><option value="support">Support</option><option value="administrateur">Administrateur</option></select>
            <SubmitButton className="btn btn-primary">Ajouter</SubmitButton>
          </ActionForm>
        </section>
      )}
    </>
  );
}
