'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useFormState } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';
import { envoyerContact, type ContactState } from '@/app/actions/contact';
import { SUJETS_CONTACT } from '@/lib/contact';
import { Field, Notice, SubmitButton } from '@/components/ui';

export function ContactForm({ nomInitial = '', emailInitial = '' }: { nomInitial?: string; emailInitial?: string }) {
  const [state, action] = useFormState<ContactState, FormData>(envoyerContact, null);
  const [t, setT] = useState('');
  const [nouveau, setNouveau] = useState(0);
  useEffect(() => { setT(String(Date.now())); }, [nouveau]);

  if (state?.envoye) {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-success/15 text-success"><CheckCircle2 size={32} /></span>
        <h2 className="mt-5 text-2xl font-bold">Message envoyé</h2>
        <p className="mt-2 max-w-sm text-muted">Merci ! Nous avons bien reçu votre message et vous répondrons par email dès que possible.</p>
        <button type="button" onClick={() => { setNouveau((n) => n + 1); window.location.reload(); }} className="btn btn-secondary mt-6">Envoyer un autre message</button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5">
      <Notice state={state ? { error: state.error } : null} />
      <input type="hidden" name="t" value={t} />
      {/* Champ piège invisible : les robots le remplissent, pas les humains */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden><label>Ne pas remplir<input name="site" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Votre nom" name="nom" required minLength={2} autoComplete="name" defaultValue={nomInitial} placeholder="Awa Ouédraogo" />
        <Field label="Votre email" name="email" type="email" required autoComplete="email" defaultValue={emailInitial} placeholder="vous@exemple.com" />
      </div>
      <div>
        <label className="label" htmlFor="sujet">Sujet</label>
        <select id="sujet" name="sujet" required defaultValue="" className="input">
          <option value="" disabled>Choisissez un sujet</option>
          {Object.entries(SUJETS_CONTACT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="message">Votre message</label>
        <textarea id="message" name="message" required minLength={10} maxLength={3000} rows={6} className="input" placeholder="Dites-nous tout : votre question, ce que vous essayez de faire, ce qui ne va pas…" />
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="consentement" required className="mt-1 h-4 w-4 shrink-0 accent-[#d9a94d]" />
        <span>J’accepte que mes informations soient utilisées pour répondre à ma demande, conformément à la <Link href="/confidentialite" target="_blank" className="font-semibold text-gold underline">politique de confidentialité</Link>.</span>
      </label>
      <SubmitButton>Envoyer mon message</SubmitButton>
    </form>
  );
}
