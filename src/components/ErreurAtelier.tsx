import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { signOut } from '@/app/actions/auth';
import { ConfirmForm } from '@/components/ConfirmForm';

/** Affichée quand l'atelier ne peut pas être lu : évite la boucle silencieuse vers l'écran de création. */
export function ErreurAtelier({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg text-center">
        <div className="mb-8 flex justify-center"><Logo size={40} /></div>
        <div className="card p-7">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-warn/15 text-warn"><AlertTriangle size={24} /></span>
          <h1 className="mt-4 text-2xl font-bold">Votre atelier est introuvable pour le moment</h1>
          <p className="mt-2 text-muted">Votre compte est bien connecté, mais l’application n’arrive pas à lire les informations de l’atelier. Vos données ne sont pas perdues.</p>
          <p className="mt-4 break-words rounded-xl bg-surface2 p-3 text-left text-xs text-muted"><strong>Détail technique :</strong> {message}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/diagnostic" className="btn btn-primary">Lancer le diagnostic</Link>
            <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe pour revenir dans votre espace." confirmer="Se déconnecter" ton="normal"><button className="btn btn-secondary w-full">Se déconnecter</button></ConfirmForm>
          </div>
        </div>
      </div>
    </div>
  );
}
