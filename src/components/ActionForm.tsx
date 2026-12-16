'use client';
import { useEffect, useRef } from 'react';
import { useFormState } from 'react-dom';
import { useDialogues } from '@/components/Dialogues';
import { Notice, type FormState } from '@/components/ui';

type Confirmation = { titre: string; message?: string; confirmer?: string; ton?: 'normal' | 'danger' };

/** Formulaire d'administration : message de résultat, confirmation éventuelle et remise à zéro après succès. */
export function ActionForm({ action, confirmation, className, reinitialiser = false, children }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>; confirmation?: Confirmation; className?: string; reinitialiser?: boolean; children: React.ReactNode;
}) {
  const [state, formAction] = useFormState(action, null);
  const { confirmer } = useDialogues();
  const ref = useRef<HTMLFormElement>(null);
  const valide = useRef(false);

  useEffect(() => { if (state?.success && reinitialiser) ref.current?.reset(); }, [state, reinitialiser]);

  async function surEnvoi(e: React.FormEvent<HTMLFormElement>) {
    if (!confirmation || valide.current) { valide.current = false; return; }
    e.preventDefault();
    if (await confirmer(confirmation)) { valide.current = true; ref.current?.requestSubmit(); }
  }
  return (
    <form ref={ref} action={formAction} onSubmit={surEnvoi} className={className}>
      {state?.error && <div className="mb-3"><Notice state={state} /></div>}
      {state?.success && <Notice state={state} />}
      {children}
    </form>
  );
}
