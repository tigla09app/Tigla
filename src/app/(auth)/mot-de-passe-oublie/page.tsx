import Link from 'next/link';
import type { Metadata } from 'next';
import { ForgotForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Mot de passe oublié' };

export default function Page({ searchParams }: { searchParams: { erreur?: string } }) {
  return (
    <>
      <h2 className="text-3xl font-bold">Mot de passe oublié</h2>
      <p className="mb-8 mt-2 text-muted">Saisissez votre email : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotForm erreur={searchParams.erreur} />
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/connexion" className="font-semibold text-gold hover:underline">Retour à la connexion</Link>
      </p>
    </>
  );
}
