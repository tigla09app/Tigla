'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { User, Users } from 'lucide-react';
import { creerAtelier, modifierAtelier, modifierProfil } from '@/app/actions/auth';
import { Field, Notice, SubmitButton } from '@/components/ui';

export function OnboardingForm() {
  const [state, action] = useFormState(creerAtelier, null);
  const [type, setType] = useState('independant');
  const choix = [
    { v: 'independant', titre: 'Je travaille seul(e)', desc: 'Couturier, couturière, tailleur ou styliste indépendant.', Icon: User },
    { v: 'atelier', titre: 'J’ai une équipe', desc: 'Atelier avec apprentis ou collaborateurs à inviter plus tard.', Icon: Users },
  ];
  return (
    <form action={action} className="space-y-6">
      <Notice state={state} />
      <input type="hidden" name="type" value={type} />
      <fieldset>
        <legend className="label">Comment travaillez-vous ?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {choix.map(({ v, titre, desc, Icon }) => (
            <button key={v} type="button" onClick={() => setType(v)} aria-pressed={type === v}
              className={`rounded-2xl border p-4 text-left transition ${type === v ? 'border-gold-bright bg-gold-bright/10 ring-4 ring-gold-bright/15' : 'border-line bg-surface hover:bg-surface2'}`}>
              <Icon size={20} className={type === v ? 'text-gold' : 'text-muted'} />
              <p className="mt-3 font-semibold">{titre}</p>
              <p className="mt-1 text-sm text-muted">{desc}</p>
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Nom de l’atelier" name="nom" required minLength={2} placeholder="Atelier Awa Couture" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Ville ou quartier" name="ville" placeholder="Ouagadougou, Gounghin" />
        <Field label="Téléphone de l’atelier" name="telephone" type="tel" placeholder="+226 70 00 00 00" />
      </div>
      <SubmitButton>Ouvrir mon atelier</SubmitButton>
    </form>
  );
}

export function AtelierSettingsForm({ atelier, peutModifier }: { atelier: { id: string; nom: string; ville: string | null; telephone: string | null; capacite_jour?: number }; peutModifier: boolean }) {
  const [state, action] = useFormState(modifierAtelier, null);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <input type="hidden" name="id" value={atelier.id} />
      <Field label="Nom de l’atelier" name="nom" required defaultValue={atelier.nom} disabled={!peutModifier} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Ville ou quartier" name="ville" defaultValue={atelier.ville ?? ''} disabled={!peutModifier} />
        <Field label="Téléphone" name="telephone" type="tel" defaultValue={atelier.telephone ?? ''} disabled={!peutModifier} />
      </div>
      <Field label="Capacité de travail par jour (en points)" name="capacite_jour" type="number" defaultValue={String(atelier.capacite_jour ?? 8)} disabled={!peutModifier}
        hint="Sert aux alertes de surcharge du calendrier. 1 point ≈ 2 heures : un vêtement simple vaut 1, moyen 2, complexe 3." />
      {peutModifier ? <SubmitButton className="btn btn-night">Enregistrer l’atelier</SubmitButton>
        : <p className="text-sm text-muted">Seuls le responsable et les gestionnaires peuvent modifier ces informations.</p>}
    </form>
  );
}

export function ProfilForm({ profil, email }: { profil: { nom_complet: string | null; telephone: string | null } | null; email?: string }) {
  const [state, action] = useFormState(modifierProfil, null);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <Field label="Nom complet" name="nom_complet" required defaultValue={profil?.nom_complet ?? ''} autoComplete="name" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Téléphone" name="telephone" type="tel" defaultValue={profil?.telephone ?? ''} autoComplete="tel" />
        <div>
          <label className="label" htmlFor="email-lecture">Adresse email</label>
          <input id="email-lecture" className="input" value={email ?? ''} disabled readOnly />
        </div>
      </div>
      <SubmitButton className="btn btn-night">Enregistrer mon profil</SubmitButton>
    </form>
  );
}
