import Link from 'next/link';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Connexion' };

export default function Page({ searchParams }: { searchParams: { erreur?: string } }) {
  return (
    <>
      <h2 className="text-3xl font-bold">Bon retour</h2>
      <p className="mb-8 mt-2 text-muted">Connectez-vous pour retrouver vos clients et vos commandes.</p>
      <LoginForm erreur={searchParams.erreur} />
      <p className="mt-8 text-center text-sm text-muted">
        Pas encore de compte ? <Link href="/inscription" className="font-semibold text-gold hover:underline">Créer mon atelier</Link>
      </p>
    </>
  );
}
