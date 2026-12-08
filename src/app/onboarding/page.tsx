import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { Logo } from '@/components/Logo';
import { OnboardingForm } from '@/components/AtelierForms';
import { ErreurAtelier } from '@/components/ErreurAtelier';
import { getContexte } from '@/lib/session';

export const metadata: Metadata = { title: 'Ouvrir mon atelier' };

export default async function Page() {
  const { membre, profil, erreur } = await getContexte();
  if (erreur) return <ErreurAtelier message={erreur} />;
  if (membre) redirect('/tableau-de-bord');
  const prenom = (profil?.nom_complet ?? '').split(' ')[0];
  return (
    <div className="min-h-screen px-5 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-xl">
        <Logo size={40} />
        <h1 className="mt-10 text-3xl font-bold sm:text-4xl">{prenom ? `Bienvenue, ${prenom}.` : 'Bienvenue.'} Ouvrons votre atelier.</h1>
        <p className="mb-8 mt-3 text-muted">Ces informations créent votre espace privé. Vous pourrez les modifier à tout moment dans les paramètres.</p>
        <div className="card p-5 sm:p-7"><OnboardingForm /></div>
      </div>
    </div>
  );
}
