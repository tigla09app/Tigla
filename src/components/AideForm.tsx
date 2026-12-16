'use client';
import { useEffect, useRef } from 'react';
import { useFormState } from 'react-dom';
import { envoyerAssistance } from '@/app/actions/assistance';
import { Field, Notice, SubmitButton } from '@/components/ui';

export function AideForm() {
  const [state, action] = useFormState(envoyerAssistance, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.success) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-5">
      <Notice state={state} />
      <Field label="Sujet" name="sujet" required minLength={3} placeholder="Ex. Je n’arrive pas à ajouter une photo" />
      <div><label className="label" htmlFor="message">Votre message</label><textarea id="message" name="message" required minLength={5} maxLength={2000} rows={5} className="input" placeholder="Décrivez ce qui se passe : ce que vous faisiez, ce que vous voyiez à l’écran…" /></div>
      <SubmitButton>Envoyer ma demande</SubmitButton>
    </form>
  );
}
