'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { Receipt } from 'lucide-react';
import { enregistrerPaiement, type PaiementState } from '@/app/actions/paiements';
import { fmtFcfa, MODES_PAIEMENT } from '@/lib/commandes';
import { Notice, SubmitButton } from '@/components/ui';

export function PaiementForm({ commandeId, solde, aujourdhui }: { commandeId: string; solde: number; aujourdhui: string }) {
  const [state, action] = useFormState<PaiementState, FormData>(enregistrerPaiement, null);
  const [montant, setMontant] = useState('');
  const [mode, setMode] = useState('especes');
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => { if (state?.success) { setMontant(''); setRef(''); setNote(''); } }, [state]);

  return (
    <form action={action} className="space-y-5">
      {state?.error && <Notice state={{ error: state.error }} />}
      {state?.success && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-3.5 text-sm text-success">
          <span className="flex-1">{state.success}</span>
          {state.recuId && <Link href={`/commandes/${commandeId}/recu/${state.recuId}`} className="btn btn-secondary py-2"><Receipt size={16} />Voir le reçu</Link>}
        </div>
      )}
      <input type="hidden" name="commande_id" value={commandeId} />

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="montant" className="text-sm font-medium">Montant reçu</label>
          <button type="button" onClick={() => setMontant(String(solde))} className="text-sm font-semibold text-gold hover:underline">Solder ({fmtFcfa(solde)})</button>
        </div>
        <div className="relative">
          <input id="montant" name="montant" inputMode="numeric" required value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^0-9]/g, ''))} className="input pr-16" placeholder="0" />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">FCFA</span>
        </div>
      </div>

      <fieldset>
        <legend className="label">Mode de paiement</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(MODES_PAIEMENT).map(([k, l]) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} className="peer sr-only" />
              <span className="flex h-11 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold transition peer-checked:border-gold-bright peer-checked:bg-gold-bright/15 peer-checked:text-gold peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/20">{l}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="paye_le" className="label">Date du paiement</label><input id="paye_le" name="paye_le" type="date" required defaultValue={aujourdhui} max={aujourdhui} className="input" /></div>
        {(mode === 'mobile_money' || mode === 'virement') && (
          <div><label htmlFor="ref" className="label">Référence de la transaction</label><input id="ref" name="reference_transaction" value={ref} onChange={(e) => setRef(e.target.value)} className="input" placeholder="N° de transaction (facultatif)" maxLength={60} /></div>
        )}
      </div>
      <div><label htmlFor="note" className="label">Note (facultatif)</label><input id="note" name="note" value={note} onChange={(e) => setNote(e.target.value)} className="input" maxLength={300} placeholder="Ex. versé par l’époux" /></div>

      <SubmitButton className="btn btn-primary w-full sm:w-auto sm:min-w-56">Enregistrer le paiement</SubmitButton>
    </form>
  );
}
