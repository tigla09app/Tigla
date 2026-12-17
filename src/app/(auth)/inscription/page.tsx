import Link from 'next/link';
import type { Metadata } from 'next';
import { SignupForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Créer un compte' };

export default function Page({ searchParams }: { searchParams: { suite?: string } }) {
  const suite = /^\/invitation\/[a-f0-9]{20,80}$/.test(searchParams.suite ?? '') ? searchParams.suite : undefined;
  return (
    <>
      <h2 className="text-3xl font-bold">Créez votre compte</h2>
      <p className="mb-8 mt-2 text-muted">Deux minutes pour ouvrir votre espace privé Tiigla.</p>
      <SignupForm suite={suite} />
      <p className="mt-8 text-center text-sm text-muted">
        Déjà inscrit ? <Link href={suite ? `/connexion?suite=${encodeURIComponent(suite)}` : '/connexion'} className="font-semibold text-gold hover:underline">Se connecter</Link>
      </p>
    </>
  );
}
