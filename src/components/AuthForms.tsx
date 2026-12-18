'use client';
import Link from 'next/link';
import { useFormState } from 'react-dom';
import { forgotPassword, resetPassword, signIn, signUp } from '@/app/actions/auth';
import { Field, Notice, PasswordField, SubmitButton } from '@/components/ui';

export function LoginForm({ erreur, suite }: { erreur?: string; suite?: string }) {
  const [state, action] = useFormState(signIn, null);
  const lienInvalide = erreur === 'lien' ? { error: 'Ce lien est expiré ou invalide. Connectez-vous ou demandez un nouveau lien.' } : null;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="suite" value={suite ?? ''} />
      <Notice state={state ?? lienInvalide} />
      <Field label="Adresse email" name="email" type="email" required autoComplete="email" placeholder="vous@exemple.com" />
      <div>
        <PasswordField />
        <div className="mt-2 text-right">
          <Link href="/mot-de-passe-oublie" className="text-sm font-medium text-gold hover:underline">Mot de passe oublié ?</Link>
        </div>
      </div>
      <SubmitButton>Se connecter</SubmitButton>
    </form>
  );
}

export function SignupForm({ suite }: { suite?: string }) {
  const [state, action] = useFormState(signUp, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="suite" value={suite ?? ''} />
      <Notice state={state} />
      <Field label="Nom complet" name="nom_complet" required autoComplete="name" placeholder="Awa Ouédraogo" />
      <Field label="Téléphone" name="telephone" type="tel" autoComplete="tel" placeholder="+226 70 00 00 00" hint="Facultatif. Utile pour vous joindre en cas de besoin." />
      <Field label="Adresse email" name="email" type="email" required autoComplete="email" placeholder="vous@exemple.com" />
      <PasswordField autoComplete="new-password" hint="Au moins 8 caractères." />
      <PasswordField label="Confirmer le mot de passe" name="confirmation" autoComplete="new-password" />
      <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="accepte" required className="mt-1 h-4 w-4 shrink-0 accent-[#d9a94d]" />
        <span>J’accepte les <Link href="/conditions" target="_blank" className="font-semibold text-gold underline">conditions d’utilisation</Link> et la <Link href="/confidentialite" target="_blank" className="font-semibold text-gold underline">politique de confidentialité</Link>.</span>
      </label>
      <SubmitButton>Créer mon compte</SubmitButton>
    </form>
  );
}

export function ForgotForm({ erreur }: { erreur?: string }) {
  const [state, action] = useFormState(forgotPassword, null);
  const lienInvalide = erreur === 'lien' ? { error: 'Ce lien est expiré ou a déjà été utilisé. Demandez-en un nouveau ci-dessous.' } : null;
  return (
    <form action={action} className="space-y-5">
      <Notice state={state ?? lienInvalide} />
      <Field label="Adresse email" name="email" type="email" required autoComplete="email" placeholder="vous@exemple.com" />
      <SubmitButton>Envoyer le lien</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useFormState(resetPassword, null);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <PasswordField label="Nouveau mot de passe" autoComplete="new-password" hint="Au moins 8 caractères." />
      <PasswordField label="Confirmer le mot de passe" name="confirmation" autoComplete="new-password" />
      <SubmitButton>Enregistrer le mot de passe</SubmitButton>
    </form>
  );
}
