import type { Metadata } from 'next';
import { Crown, Users } from 'lucide-react';
import { PageHeader } from '@/components/ComingSoon';
import { AtelierSettingsForm, ProfilForm } from '@/components/AtelierForms';
import { ThemeToggle } from '@/components/ThemeToggle';
import { InstallCard } from '@/components/Pwa';
import { getContexte, PLANS, ROLES, TYPES_ATELIER } from '@/lib/session';

export const metadata: Metadata = { title: 'Paramètres' };

export default async function Page() {
  const { user, profil, membre } = await getContexte();
  if (!membre) return null;
  const { atelier, role } = membre;
  const peutModifier = role === 'proprietaire' || role === 'gestionnaire';

  return (
    <>
      <PageHeader titre="Paramètres" sous="Votre profil, votre atelier et vos préférences d’affichage." />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Mon profil</h2>
          <p className="mb-5 mt-1 text-sm text-muted">Rôle dans l’atelier : {ROLES[role]}</p>
          <ProfilForm profil={profil} email={user.email} />
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Mon atelier</h2>
          <p className="mb-5 mt-1 text-sm text-muted">{TYPES_ATELIER[atelier.type] ?? atelier.type}</p>
          <AtelierSettingsForm atelier={atelier} peutModifier={peutModifier} />
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Apparence</h2>
          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-sm text-muted">Passez du thème clair au thème sombre. Votre choix est mémorisé sur cet appareil.</p>
            <ThemeToggle className="border border-line" />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Application</h2>
          <div className="mt-4"><InstallCard /></div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Abonnement et équipe</h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-surface2 p-3.5">
              <Crown size={20} className="text-gold" />
              <p className="text-sm">Formule actuelle : <strong>{PLANS[atelier.plan] ?? atelier.plan}</strong></p>
              <span className="badge ml-auto bg-gold-bright/20 text-gold">V9</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-surface2 p-3.5">
              <Users size={20} className="text-gold" />
              <p className="text-sm">Inviter des collaborateurs</p>
              <span className="badge ml-auto bg-gold-bright/20 text-gold">V11</span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
