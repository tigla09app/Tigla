'use client';
import { useRef } from 'react';
import { useDialogues } from '@/components/Dialogues';

/** Formulaire qui demande une confirmation (fenêtre TIGLA) avant d'exécuter son action. */
export function ConfirmForm({ action, titre, message, confirmer = 'Confirmer', ton = 'danger', className, children }: {
  action: (fd: FormData) => void | Promise<void>; titre: string; message?: string; confirmer?: string; ton?: 'normal' | 'danger'; className?: string; children: React.ReactNode;
}) {
  const { confirmer: demander } = useDialogues();
  const ref = useRef<HTMLFormElement>(null);
  const valide = useRef(false);

  async function surEnvoi(e: React.FormEvent<HTMLFormElement>) {
    if (valide.current) { valide.current = false; return; }
    e.preventDefault();
    if (await demander({ titre, message, confirmer, ton })) { valide.current = true; ref.current?.requestSubmit(); }
  }
  return <form ref={ref} action={action} onSubmit={surEnvoi} className={className}>{children}</form>;
}
