import type { Metadata } from 'next';
import Link from 'next/link';
import { Crown, LogOut, Users } from 'lucide-react';
import { PageHeader } from '@/components/ComingSoon';
import { AtelierSettingsForm, ProfilForm } from '@/components/AtelierForms';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PhotoUploader } from '@/components/PhotoUploader';
import { ConfirmForm } from '@/components/ConfirmForm';
import { urlAvatar } from '@/lib/medias';
import { signOut } from '@/app/actions/auth';
import { InstallCard } from '@/components/Pwa';
import { PreferencesForm, PushCard } from '@/components/NotificationsSettings';
import { getContexte, PLANS, ROLES, TYPES_ATELIER } from '@/lib/session';

export const metadata: Metadata = { title: 'Paramètres' };

export default async function Page() {
  const { supabase, user, profil, membre, droits } = await getContexte();
  const { data: prefs } = await supabase.from('preferences_notifications').select('j7, j3, j1, j0, retard, essayage, solde').eq('user_id', user.id).maybeSingle();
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
          <div className="mb-6 border-b border-line pb-6"><PhotoUploader cible="profil" proprietaireId={user.id} nom={profil?.nom_complet || user.email || ''} url={urlAvatar(profil?.photo_path)} /></div>
          <ProfilForm profil={profil} email={user.email} />
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Mon atelier</h2>
          <p className="mb-5 mt-1 text-sm text-muted">{TYPES_ATELIER[atelier.type] ?? atelier.type}</p>
          <div className="mb-6 border-b border-line pb-6"><PhotoUploader cible="atelier" proprietaireId={atelier.id} nom={atelier.nom} url={urlAvatar(atelier.logo_path)} modifiable={peutModifier} /></div>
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

        <section className="card p-6 xl:col-span-2">
          <h2 className="text-xl font-bold">Notifications et rappels</h2>
          {droits.fonctionnalites.notifications === false ? (
            <p className="mt-4 rounded-xl bg-surface2 p-4 text-sm text-muted">Les notifications et rappels automatiques sont inclus dans la formule Professionnelle et la formule Atelier. <Link href="/abonnement" className="font-semibold text-gold hover:underline">Voir les formules</Link></p>
          ) : (
          <div className="mt-4 grid gap-8 lg:grid-cols-2">
            <div><h3 className="mb-3 font-semibold">Sur cet appareil</h3><PushCard /></div>
            <div><h3 className="mb-1 font-semibold">Rappels souhaités</h3><PreferencesForm prefs={prefs as any} /></div>
          </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Session</h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Connecté avec {user.email}.</p>
            <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe pour revenir dans votre espace." confirmer="Se déconnecter" ton="normal"><button className="btn btn-secondary"><LogOut size={17} />Se déconnecter</button></ConfirmForm>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Abonnement et équipe</h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-surface2 p-3.5">
              <Crown size={20} className="text-gold" />
              <p className="text-sm">Formule actuelle : <strong>{droits.formule?.nom ?? PLANS[atelier.plan] ?? atelier.plan}</strong></p>
              <Link href="/abonnement" className="ml-auto text-sm font-semibold text-gold hover:underline">Gérer</Link>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-surface2 p-3.5">
              <Users size={20} className="text-gold" />
              <p className="text-sm">Équipe et collaborateurs</p>
              <Link href="/equipe" className="ml-auto text-sm font-semibold text-gold hover:underline">Gérer</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
