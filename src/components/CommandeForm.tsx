'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';
import { enregistrerCommande } from '@/app/actions/commandes';
import { PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { ClientPicker, type ClientChoisi } from '@/components/ClientPicker';
import { Notice, SubmitButton } from '@/components/ui';

type Vet = { id?: string; type: string; libelle: string };
type Props = {
  initial?: { id: string; client: ClientChoisi; date_reception: string; date_essayage: string | null; date_livraison_prevue: string | null; prix_total: number; priorite: string; observations: string | null; vetements: Vet[] };
  client?: ClientChoisi | null;
  aujourdhui: string;
  annuler: string;
};

export function CommandeForm({ initial, client, aujourdhui, annuler }: Props) {
  const [state, action] = useFormState(enregistrerCommande, null);
  const [choisi, setChoisi] = useState<ClientChoisi | null>(initial?.client ?? client ?? null);
  const [vetements, setVetements] = useState<Vet[]>(initial?.vetements?.length ? initial.vetements : [{ type: 'robe', libelle: '' }]);
  const [reception, setReception] = useState(initial?.date_reception ?? aujourdhui);
  const [essayage, setEssayage] = useState(initial?.date_essayage ?? '');
  const [livraison, setLivraison] = useState(initial?.date_livraison_prevue ?? '');
  const [priorite, setPriorite] = useState(initial?.priorite ?? 'normale');
  const [prix, setPrix] = useState(initial ? String(initial.prix_total) : '');
  const [obs, setObs] = useState(initial?.observations ?? '');

  const payload = JSON.stringify({ id: initial?.id, client_id: choisi?.id, vetements, date_reception: reception, date_essayage: essayage || null, date_livraison: livraison, priorite, prix, observations: obs });
  const majVet = (i: number, ch: Partial<Vet>) => setVetements((v) => v.map((x, j) => (j === i ? { ...x, ...ch } : x)));

  return (
    <form action={action} className="space-y-8">
      <Notice state={state} />
      <input type="hidden" name="payload" value={payload} />

      <section>
        <h2 className="label">Pour qui coud-on ?</h2>
        {initial ? (
          <div className="rounded-xl border border-line bg-surface2 p-3.5 text-sm"><strong>{initial.client.prenom} {initial.client.nom}</strong><span className="text-muted"> · le client ne peut pas être changé après la création</span></div>
        ) : <ClientPicker valeur={choisi} onChoisir={setChoisi} />}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="label mb-0">Vêtements de la commande</h2>
          <button type="button" onClick={() => setVetements((v) => [...v, { type: 'robe', libelle: '' }])} className="btn btn-secondary py-2"><Plus size={16} />Ajouter un vêtement</button>
        </div>
        <ul className="space-y-3">
          {vetements.map((v, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[11rem_1fr_auto]">
              <select value={v.type} onChange={(e) => majVet(i, { type: e.target.value })} className="input" aria-label="Type de vêtement">
                {Object.entries(TYPES_VETEMENT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <button type="button" onClick={() => setVetements((x) => x.filter((_, j) => j !== i))} disabled={vetements.length === 1} className="btn-icon sm:order-3 disabled:opacity-30" aria-label="Retirer ce vêtement"><Trash2 size={17} /></button>
              <input value={v.libelle} onChange={(e) => majVet(i, { libelle: e.target.value })} className="input col-span-2 sm:col-span-1 sm:order-2" placeholder="Description (ex. robe longue de cérémonie)" maxLength={80} aria-label="Description du vêtement" />
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        <div><label htmlFor="rec" className="label">Date de réception</label><input id="rec" type="date" required value={reception} onChange={(e) => setReception(e.target.value)} className="input" /></div>
        <div><label htmlFor="ess" className="label">Essayage (facultatif)</label><input id="ess" type="date" value={essayage} min={reception} onChange={(e) => setEssayage(e.target.value)} className="input" /></div>
        <div><label htmlFor="liv" className="label">Livraison prévue</label><input id="liv" type="date" required value={livraison} min={reception} onChange={(e) => setLivraison(e.target.value)} className="input" /></div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="prix" className="label">Prix total de la confection</label>
          <div className="relative"><input id="prix" inputMode="numeric" value={prix} onChange={(e) => setPrix(e.target.value.replace(/[^0-9]/g, ''))} className="input pr-16" placeholder="0" /><span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">FCFA</span></div>
          <p className="mt-1.5 text-xs text-muted">Les avances et paiements s’enregistrent à l’étape suivante.</p>
        </div>
        <fieldset>
          <legend className="label">Priorité</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(PRIORITES).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={priorite === k} onClick={() => setPriorite(k)}
                className={`h-11 rounded-xl border text-sm font-semibold transition ${priorite === k ? (k === 'urgente' ? 'border-danger bg-danger/10 text-danger' : 'border-gold-bright bg-gold-bright/15 text-gold') : 'border-line bg-surface hover:bg-surface2'}`}>{l}</button>
            ))}
          </div>
        </fieldset>
      </section>

      <div>
        <label htmlFor="obs" className="label">Observations (facultatif)</label>
        <textarea id="obs" rows={3} value={obs} onChange={(e) => setObs(e.target.value)} className="input" placeholder="Consignes particulières, détails à ne pas oublier…" maxLength={1000} />
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={annuler} className="btn btn-secondary">Annuler</Link>
        <SubmitButton className="btn btn-primary sm:min-w-52">{initial ? 'Enregistrer les modifications' : 'Créer la commande'}</SubmitButton>
      </div>
    </form>
  );
}
