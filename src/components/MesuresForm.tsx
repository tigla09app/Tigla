'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { History, Plus, Trash2 } from 'lucide-react';
import { enregistrerMesures } from '@/app/actions/mesures';
import { CHAMPS, fmt, MODELES, parseMesure, type FicheMesures } from '@/lib/mesures';
import { Notice, SubmitButton } from '@/components/ui';

type Props = {
  client: { id: string; prenom: string; nom: string; categorie: string };
  derniere: FicheMesures | null;
  aujourdhui: string;
  annuler: string;
};

const dateFr = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export function MesuresForm({ client, derniere, aujourdhui, annuler }: Props) {
  const [state, action] = useFormState(enregistrerMesures, null);
  const [modele, setModele] = useState<string>(derniere?.modele ?? client.categorie);
  const [valeurs, setValeurs] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(derniere?.mesures ?? {}).map(([k, v]) => [k, fmt(v)])));
  const [perso, setPerso] = useState<{ label: string; valeur: string }[]>(() =>
    derniere?.champs_perso?.length ? derniere.champs_perso.map((c) => ({ label: c.label, valeur: fmt(c.valeur) })) : modele === 'personnalise' ? [{ label: '', valeur: '' }] : []);
  const [date, setDate] = useState(aujourdhui);
  const [note, setNote] = useState('');

  const gabarit = MODELES[modele]?.champs ?? [];
  const autres = Object.keys(valeurs).filter((k) => valeurs[k] && k in CHAMPS && !gabarit.includes(k));
  const payload = JSON.stringify({ client_id: client.id, modele, mesures: valeurs, perso, prise_le: date, note });

  const saisir = (k: string, v: string) => setValeurs((o) => ({ ...o, [k]: v.replace(/[^0-9.,]/g, '') }));
  const choisirModele = (m: string) => {
    setModele(m);
    if (m === 'personnalise' && perso.length === 0) setPerso([{ label: '', valeur: '' }]);
  };

  const champ = (k: string) => {
    const avant = derniere?.mesures?.[k];
    const actuel = parseMesure(valeurs[k]);
    const modifie = avant !== undefined && actuel !== null && actuel !== avant;
    return (
      <div key={k}>
        <label htmlFor={`m-${k}`} className="mb-1.5 block text-sm font-medium">{CHAMPS[k]}</label>
        <div className="relative">
          <input id={`m-${k}`} inputMode="decimal" autoComplete="off" value={valeurs[k] ?? ''} onChange={(e) => saisir(k, e.target.value)}
            className={`input pr-12 ${modifie ? 'border-gold-bright ring-4 ring-gold-bright/15' : ''}`} placeholder="0" />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">cm</span>
        </div>
        {modifie && <p className="mt-1 text-xs text-gold">Avant : {fmt(avant!)} cm</p>}
      </div>
    );
  };

  return (
    <form action={action} className="space-y-7">
      <Notice state={state} />
      <input type="hidden" name="payload" value={payload} />

      {derniere && (
        <div className="flex items-start gap-3 rounded-xl bg-indigo-soft p-3.5 text-sm text-indigo">
          <History size={18} className="mt-0.5 shrink-0" />
          <span>Champs pré-remplis avec les mesures du <strong>{dateFr(derniere.prise_le)}</strong>. Vérifiez chaque valeur et corrigez ce qui a changé : les mesures modifiées sont signalées en or, et l’ancienne fiche est conservée.</span>
        </div>
      )}

      <fieldset>
        <legend className="label">Modèle de fiche</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(MODELES).map(([v, m]) => (
            <button key={v} type="button" onClick={() => choisirModele(v)} aria-pressed={modele === v}
              className={`h-11 rounded-xl border text-sm font-semibold transition ${modele === v ? 'border-gold-bright bg-gold-bright/15 text-gold' : 'border-line bg-surface hover:bg-surface2'}`}>{m.label}</button>
          ))}
        </div>
      </fieldset>

      {gabarit.length > 0 && <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{gabarit.map(champ)}</div>}

      {autres.length > 0 && (
        <div>
          <p className="mb-3 text-sm font-semibold text-muted">Autres mesures déjà saisies</p>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{autres.map(champ)}</div>
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">{modele === 'personnalise' ? 'Vos mesures' : 'Autres mesures'}</p>
          <button type="button" onClick={() => setPerso((p) => [...p, { label: '', valeur: '' }])} className="btn btn-secondary py-2"><Plus size={16} />Ajouter une mesure</button>
        </div>
        <datalist id="suggestions">{Object.values(CHAMPS).map((l) => <option key={l} value={l} />)}</datalist>
        {perso.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">Une mesure particulière à retenir ? Ajoutez-la avec le nom de votre choix (tour de tête, longueur d’épaule à poitrine…).</p>
        ) : (
          <ul className="space-y-3">
            {perso.map((c, i) => (
              <li key={i} className="grid grid-cols-[1fr_7rem_auto] items-center gap-2 sm:grid-cols-[1fr_9rem_auto]">
                <input list="suggestions" value={c.label} onChange={(e) => setPerso((p) => p.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="input" placeholder="Nom de la mesure" aria-label="Nom de la mesure" maxLength={40} />
                <div className="relative">
                  <input inputMode="decimal" value={c.valeur} onChange={(e) => setPerso((p) => p.map((x, j) => (j === i ? { ...x, valeur: e.target.value.replace(/[^0-9.,]/g, '') } : x)))} className="input pr-10" placeholder="0" aria-label="Valeur en centimètres" />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">cm</span>
                </div>
                <button type="button" onClick={() => setPerso((p) => p.filter((_, j) => j !== i))} className="btn-icon" aria-label="Retirer cette mesure"><Trash2 size={17} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
        <div>
          <label htmlFor="date" className="label">Date de prise</label>
          <input id="date" type="date" value={date} max={aujourdhui} onChange={(e) => setDate(e.target.value)} className="input" required />
        </div>
        <div>
          <label htmlFor="note" className="label">Note (facultatif)</label>
          <input id="note" value={note} onChange={(e) => setNote(e.target.value)} className="input" maxLength={500} placeholder="Ex. mesures prises après perte de poids, aisance souhaitée…" />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={annuler} className="btn btn-secondary">Annuler</Link>
        <SubmitButton className="btn btn-primary sm:min-w-52">Enregistrer les mesures</SubmitButton>
      </div>
    </form>
  );
}
