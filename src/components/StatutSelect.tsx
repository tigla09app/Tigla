'use client';
import { STATUTS_COMMANDE } from '@/lib/statuts';

/** Liste de statuts qui s'enregistre dès qu'on choisit une valeur. */
export function StatutSelect({ action, id, valeur, commandeId, classes = '' }: { action: (fd: FormData) => void | Promise<void>; id: string; valeur: string; commandeId?: string; classes?: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {commandeId && <input type="hidden" name="commande_id" value={commandeId} />}
      <select name="statut" defaultValue={valeur} onChange={(e) => e.currentTarget.form?.requestSubmit()} aria-label="Changer le statut" className={`input py-2 ${classes}`}>
        {STATUTS_COMMANDE.map((s) => <option key={s.cle} value={s.cle}>{s.label}</option>)}
      </select>
    </form>
  );
}
