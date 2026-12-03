'use client';
import Link from 'next/link';
import { useFormState } from 'react-dom';
import { AlertTriangle, UserRound } from 'lucide-react';
import { enregistrerClient } from '@/app/actions/clients';
import { CATEGORIES, RELATIONS, type ClientState } from '@/lib/clients';
import { Field, Notice, SubmitButton } from '@/components/ui';

type Props = {
  initial?: { id: string; nom: string; prenom: string; telephone: string | null; adresse: string | null; observations: string | null; categorie: string; relation: string | null };
  principal?: { id: string; nom: string; prenom: string; adresse: string | null } | null;
  annuler: string;
};

export function ClientForm({ initial, principal, annuler }: Props) {
  const [state, action] = useFormState<ClientState, FormData>(enregistrerClient, null);
  const estProche = !!principal || !!initial?.relation;

  return (
    <form action={action} className="space-y-6">
      {state?.error && <Notice state={{ error: state.error }} />}

      {state?.doublons && state.doublons.length > 0 && (
        <div className="rounded-xl border border-warn/30 bg-warn/10 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-warn"><AlertTriangle size={17} />Fiches qui ressemblent à celle-ci</p>
          <ul className="mt-3 space-y-2">
            {state.doublons.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface p-3 text-sm">
                <span className="font-semibold">{d.prenom} {d.nom}</span>
                <span className="text-muted">{d.telephone ?? 'Sans téléphone'}</span>
                <Link href={`/clients/${d.id}`} target="_blank" className="font-semibold text-gold hover:underline">Ouvrir la fiche</Link>
                {d.raison === 'telephone' && <Link href={`/clients/nouveau?principal=${d.id}`} className="ml-auto font-semibold text-indigo hover:underline">Ajouter comme proche</Link>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {initial && <input type="hidden" name="id" value={initial.id} />}
      {principal && <input type="hidden" name="principal_id" value={principal.id} />}

      {principal && (
        <div className="flex items-center gap-3 rounded-xl bg-indigo-soft p-3.5 text-sm text-indigo">
          <UserRound size={18} className="shrink-0" />
          <span>Proche de <strong>{principal.prenom} {principal.nom}</strong>, qui reste l’interlocuteur principal.</span>
        </div>
      )}

      {estProche && (
        <div>
          <label htmlFor="relation" className="label">Lien avec le client principal</label>
          <select id="relation" name="relation" className="input" defaultValue={initial?.relation ?? 'conjoint'}>
            {Object.entries(RELATIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="label">Pour qui coud-on ?</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(CATEGORIES).map(([v, l]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="categorie" value={v} defaultChecked={(initial?.categorie ?? 'femme') === v} className="peer sr-only" />
              <span className="flex h-11 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold transition peer-checked:border-gold-bright peer-checked:bg-gold-bright/15 peer-checked:text-gold peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/20">{l}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Prénom" name="prenom" required defaultValue={initial?.prenom} autoComplete="off" />
        <Field label="Nom" name="nom" required defaultValue={initial?.nom} autoComplete="off" />
      </div>
      <Field label={estProche ? 'Téléphone (facultatif)' : 'Téléphone'} name="telephone" type="tel" required={!estProche}
        defaultValue={initial?.telephone ?? ''} placeholder="+226 70 00 00 00" autoComplete="off"
        hint={estProche ? 'Laissez vide si cette personne partage le numéro du client principal.' : 'Le numéro sert aussi à retrouver la fiche et à éviter les doublons.'} />
      <Field label="Adresse ou quartier (facultatif)" name="adresse" defaultValue={initial?.adresse ?? principal?.adresse ?? ''} placeholder="Gounghin, secteur 4" autoComplete="off" />
      <div>
        <label htmlFor="observations" className="label">Observations (facultatif)</label>
        <textarea id="observations" name="observations" rows={3} className="input" defaultValue={initial?.observations ?? ''}
          placeholder="Préférences, particularités, consignes à retenir…" />
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={annuler} className="btn btn-secondary">Annuler</Link>
        {state?.peutForcer && <button type="submit" name="force" value="1" className="btn btn-night">Créer quand même</button>}
        <SubmitButton className="btn btn-primary sm:min-w-48">{initial ? 'Enregistrer les modifications' : estProche ? 'Ajouter ce proche' : 'Créer le client'}</SubmitButton>
      </div>
    </form>
  );
}
