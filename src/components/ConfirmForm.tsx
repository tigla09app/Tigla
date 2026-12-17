'use client';
import { startTransition, useRef } from 'react';
import { useDialogues } from '@/components/Dialogues';

/** Formulaire qui demande une confirmation (fenêtre Tiigla) avant d'exécuter son action. */
export function ConfirmForm({ action, titre, message, confirmer = 'Confirmer', ton = 'danger', className, children }: {
  action: (fd: FormData) => void | Promise<void>; titre: string; message?: string; confirmer?: string; ton?: 'normal' | 'danger'; className?: string; children: React.ReactNode;
}) {
  const { confirmer: demander } = useDialogues();
  const ref = useRef<HTMLFormElement>(null);
  const valide = useRef(false);

  async function surEnvoi(e: React.FormEvent<HTMLFormElement>) {
    if (valide.current) { valide.current = false; return; }
    e.preventDefault();
    const donnees = ref.current ? new FormData(ref.current) : null;
    if (await demander({ titre, message, confirmer, ton })) {
      if (ref.current && ref.current.isConnected) { valide.current = true; ref.current.requestSubmit(); }
      else if (donnees) startTransition(async () => { await action(donnees); }); // le formulaire a disparu entre-temps : on exécute l'action directement
    }
  }
  return <form ref={ref} action={action} onSubmit={surEnvoi} className={className}>{children}</form>;
}
