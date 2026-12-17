import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MailCheck, MailX } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Logo } from '@/components/Logo';
import { AccepterForm } from '@/components/EquipeUi';
import { ROLES_EQUIPE } from '@/lib/permissions';

export const metadata: Metadata = { title: 'Invitation', robots: { index: false } };
const RAISONS: Record<string, string> = {
  expiree: 'Cette invitation a expiré. Demandez-en une nouvelle au responsable de l’atelier.',
  acceptee: 'Cette invitation a déjà été utilisée.',
  annulee: 'Cette invitation a été annulée par le responsable de l’atelier.',
  inconnue: 'Ce lien d’invitation n’est pas valide. Vérifiez qu’il est complet.',
};

export default async function Page({ params }: { params: { jeton: string } }) {
  if (!/^[a-f0-9]{20,80}$/.test(params.jeton)) notFound();
  const supabase = createClient();
  const [{ data }, { data: { session } }] = await Promise.all([supabase.rpc('invitation_infos', { p_jeton: params.jeton }), supabase.auth.getSession()]);
  const info: any = data ?? { valide: false, raison: 'inconnue' };
  const suite = encodeURIComponent(`/invitation/${params.jeton}`);

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 flex justify-center"><Logo size={40} /></div>
        <div className="card p-7">
          {info.valide ? (
            <>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-bright/20 text-gold"><MailCheck size={24} /></span>
              <h1 className="mt-4 text-2xl font-bold">Vous êtes invité(e)</h1>
              <p className="mt-2 text-muted">Rejoignez l’atelier <strong className="text-ink">{info.atelier}</strong> en tant que <strong className="text-ink">{ROLES_EQUIPE[info.role]?.toLowerCase()}</strong>.</p>
              <p className="mt-1 text-sm text-muted">Invitation envoyée à {info.email_indice}</p>
              <div className="mt-6">
                {session ? (
                  <><p className="mb-4 text-sm text-muted">Connecté en tant que {session.user.email}</p><AccepterForm jeton={params.jeton} /></>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted">Connectez-vous, ou créez votre compte avec l’adresse invitée.</p>
                    <Link href={`/inscription?suite=${suite}`} className="btn btn-primary w-full">Créer mon compte</Link>
                    <Link href={`/connexion?suite=${suite}`} className="btn btn-secondary w-full">J’ai déjà un compte</Link>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/15 text-danger"><MailX size={24} /></span>
              <h1 className="mt-4 text-2xl font-bold">Invitation indisponible</h1>
              <p className="mt-2 text-muted">{RAISONS[info.raison] ?? RAISONS.inconnue}</p>
              <Link href="/" className="btn btn-secondary mt-6">Retour à l’accueil</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
