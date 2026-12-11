'use client';
import { STATUTS_COMMANDE } from '@/lib/statuts';
import { useDialogues } from '@/components/Dialogues';

/** Liste de statuts qui s'enregistre dès qu'on choisit une valeur. */
export function StatutSelect({ action, id, valeur, commandeId, classes = '' }: { action: (fd: FormData) => void | Promise<void>; id: string; valeur: string; commandeId?: string; classes?: string }) {
  const { confirmer } = useDialogues();
  async function changer(e: React.ChangeEvent<HTMLSelectElement>) {
    const liste = e.currentTarget; const formulaire = liste.form;
    if (liste.value === 'annulee' && !(await confirmer({ titre: 'Annuler cette commande ?', message: 'Les paiements ne seront plus acceptés sur une commande annulée. Vous pourrez la remettre en cours en changeant son statut.', confirmer: 'Annuler la commande' }))) { liste.value = valeur; return; }
    formulaire?.requestSubmit();
  }
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {commandeId && <input type="hidden" name="commande_id" value={commandeId} />}
      <select name="statut" defaultValue={valeur} onChange={changer} aria-label="Changer le statut" className={`input py-2 ${classes}`}>
        {STATUTS_COMMANDE.map((s) => <option key={s.cle} value={s.cle}>{s.label}</option>)}
      </select>
    </form>
  );
}
