import type { Metadata } from 'next';
import { ResetForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Nouveau mot de passe' };

export default function Page() {
  return (
    <>
      <h2 className="text-3xl font-bold">Nouveau mot de passe</h2>
      <p className="mb-8 mt-2 text-muted">Choisissez un mot de passe que vous retiendrez facilement.</p>
      <ResetForm />
    </>
  );
}
