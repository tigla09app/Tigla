'use client';
import { useEffect, useState } from 'react';
import { useDialogues } from '@/components/Dialogues';
import { useFormStatus } from 'react-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';

export type FormState = { error?: string; success?: string } | null;

export function SubmitButton({ children, className = 'btn btn-primary w-full' }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 className="animate-spin" size={16} />}
      {children}
    </button>
  );
}

type FieldProps = {
  label: string; name: string; type?: string; placeholder?: string; required?: boolean;
  defaultValue?: string; autoComplete?: string; hint?: string; minLength?: number; disabled?: boolean;
};

export function Field({ label, name, hint, ...rest }: FieldProps) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} className="input" {...rest} />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label = 'Mot de passe', name = 'password', autoComplete = 'current-password', hint }: { label?: string; name?: string; autoComplete?: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <div className="relative">
        <input id={name} name={name} type={visible ? 'text' : 'password'} required minLength={8}
          autoComplete={autoComplete} className="input pr-12" placeholder="••••••••" />
        <button type="button" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink">
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Notice({ state }: { state: FormState | undefined }) {
  const { toast } = useDialogues();
  useEffect(() => { if (state?.success) toast('succes', state.success); }, [state, toast]);
  if (!state?.error) return null;
  const erreur = !!state.error;
  return (
    <div role={erreur ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${erreur ? 'border-danger/30 bg-danger/10 text-danger' : 'border-success/30 bg-success/10 text-success'}`}>
      {erreur ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
      <span>{state.error ?? state.success}</span>
    </div>
  );
}
