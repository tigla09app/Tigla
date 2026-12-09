'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { AlertTriangle, CalendarCheck, Plus, Trash2 } from 'lucide-react';
import { enregistrerCommande } from '@/app/actions/commandes';
import { verifierCharge, type VerifCharge } from '@/app/actions/calendrier';
import { COMPLEXITES, pointsVetement } from '@/lib/charge';
import { dateCourte } from '@/lib/commandes';
import { PRIORITES, TYPES_VETEMENT } from '@/lib/commandes';
import { ClientPicker, type ClientChoisi } from '@/components/ClientPicker';
import { Notice, SubmitButton } from '@/components/ui';

type Vet = { id?: string; type: string; libelle: string; complexite: string; heures: string };
type Props = {
  initial?: { id: string; client: ClientChoisi; date_reception: string; date_essayage: string | null; date_livraison_prevue: string | null; prix_total: number; priorite: string; observations: string | null; vetements: Vet[] };
  client?: ClientChoisi | null;
  aujourdhui: string;
  annuler: string;
};

export function CommandeForm({ initial, client, aujourdhui, annuler }: Props) {
  const [state, action] = useFormState(enregistrerCommande, null);
  const [choisi, setChoisi] = useState<ClientChoisi | null>(initial?.client ?? client ?? null);
  const [vetements, setVetements] = useState<Vet[]>(initial?.vetements?.length ? initial.vetements : [{ type: 'robe', libelle: '', complexite: 'moyenne', heures: '' }]);
  const [reception, setReception] = useState(initial?.date_reception ?? aujourdhui);
  const [essayage, setEssayage] = useState(initial?.date_essayage ?? '');
  const [livraison, setLivraison] = useState(initial?.date_livraison_prevue ?? '');
  const [priorite, setPriorite] = useState(initial?.priorite ?? 'normale');
  const [prix, setPrix] = useState(initial ? String(initial.prix_total) : '');
  const [obs, setObs] = useState(initial?.observations ?? '');

  const payload = JSON.stringify({ id: initial?.id, client_id: choisi?.id, vetements, date_reception: reception, date_essayage: essayage || null, date_livraison: livraison, priorite, prix, observations: obs });
  const [charge, setCharge] = useState<VerifCharge>(null);
  const pointsCommande = Math.round(vetements.reduce((t, v) => t + pointsVetement({ complexite: v.complexite, temps_estime_heures: v.heures ? Number(v.heures.replace(',', '.')) : null }), 0) * 10) / 10;
  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(livraison)) { setCharge(null); return; }
    const t = setTimeout(() => { verifierCharge({ date: livraison, points: pointsCommande, exclure: initial?.id }).then(setCharge).catch(() => setCharge(null)); }, 450);
    return () => clearTimeout(t);
  }, [livraison, pointsCommande, initial?.id]);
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
          <button type="button" onClick={() => setVetements((v) => [...v, { type: 'robe', libelle: '', complexite: 'moyenne', heures: '' }])} className="btn btn-secondary py-2"><Plus size={16} />Ajouter un vêtement</button>
        </div>
        <ul className="space-y-3">
          {vetements.map((v, i) => (
            <li key={i} className="rounded-xl border border-line p-3">
              <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[11rem_1fr_auto]">
                <select value={v.type} onChange={(e) => majVet(i, { type: e.target.value })} className="input" aria-label="Type de vêtement">
                  {Object.entries(TYPES_VETEMENT).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <button type="button" onClick={() => setVetements((x) => x.filter((_, j) => j !== i))} disabled={vetements.length === 1} className="btn-icon disabled:opacity-30 sm:order-3" aria-label="Retirer ce vêtement"><Trash2 size={17} /></button>
                <input value={v.libelle} onChange={(e) => majVet(i, { libelle: e.target.value })} className="input col-span-2 sm:order-2 sm:col-span-1" placeholder="Description (ex. robe longue de cérémonie)" maxLength={80} aria-label="Description du vêtement" />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select value={v.complexite} onChange={(e) => majVet(i, { complexite: e.target.value })} className="input py-2.5" aria-label="Complexité">
                  {Object.entries(COMPLEXITES).map(([k, l]) => <option key={k} value={k}>Complexité : {l.toLowerCase()}</option>)}
                </select>
                <div className="relative"><input inputMode="decimal" value={v.heures} onChange={(e) => majVet(i, { heures: e.target.value.replace(/[^0-9.,]/g, '') })} className="input py-2.5 pr-14" placeholder="Temps estimé" aria-label="Temps estimé en heures" /><span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">heures</span></div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        <div><label htmlFor="rec" className="label">Date de réception</label><input id="rec" type="date" required value={reception} onChange={(e) => setReception(e.target.value)} className="input" /></div>
        <div><label htmlFor="ess" className="label">Essayage (facultatif)</label><input id="ess" type="date" value={essayage} min={reception} onChange={(e) => setEssayage(e.target.value)} className="input" /></div>
        <div><label htmlFor="liv" className="label">Livraison prévue</label><input id="liv" type="date" required value={livraison} min={reception} onChange={(e) => setLivraison(e.target.value)} className="input" /></div>
      </section>

      {charge && !charge.error && charge.niveau && charge.niveau !== 'libre' && (
        <div role="status" className={`rounded-xl border p-4 text-sm ${charge.niveau === 'surcharge' ? 'border-danger/30 bg-danger/10 text-danger' : charge.niveau === 'chargee' ? 'border-warn/30 bg-warn/10 text-warn' : 'border-success/30 bg-success/10 text-success'}`}>
          <p className="flex items-start gap-2 font-semibold">{charge.niveau === 'normale' ? <CalendarCheck size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
            <span>{charge.niveau === 'normale' ? 'Cette date est compatible avec votre planning.' : 'Vous avez déjà plusieurs commandes prévues pour cette date. Vérifiez votre planning avant de confirmer ce nouveau délai.'}</span></p>
          <p className="mt-1.5 pl-7 opacity-90">{charge.existant!.commandes} commande{charge.existant!.commandes > 1 ? 's' : ''} déjà prévue{charge.existant!.commandes > 1 ? 's' : ''} ce jour-là. Avec celle-ci : {String(charge.total).replace('.', ',')} points sur {charge.capacite} de capacité.</p>
          {charge.alternatives && charge.alternatives.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 pl-7"><span className="font-medium">Dates plus libres :</span>
              {charge.alternatives.map((a) => <button key={a.date} type="button" onClick={() => setLivraison(a.date)} className="rounded-full border border-current px-3 py-1 text-xs font-semibold hover:bg-white/40">{dateCourte(a.date)}</button>)}
            </div>
          )}
        </div>
      )}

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
