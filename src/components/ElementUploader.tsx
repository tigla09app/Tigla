'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, Plus, Shirt, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { preparerImage } from '@/lib/image';
import { ORIGINES } from '@/lib/commandes';
import { ajouterElement } from '@/app/actions/commandes';

/** Ajout d'un tissu ou d'un modèle (photo prise au téléphone ou importée). */
export function ElementUploader({ commandeId, atelierId }: { commandeId: string; atelierId: string }) {
  const router = useRouter();
  const entree = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<'tissu' | 'modele' | null>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [couleur, setCouleur] = useState(''); const [description, setDescription] = useState(''); const [quantite, setQuantite] = useState('');
  const [origine, setOrigine] = useState<'client' | 'atelier'>('client');
  const [occupe, setOccupe] = useState(false); const [erreur, setErreur] = useState<string | null>(null);

  function fermer() { setType(null); setFichier(null); setApercu(null); setCouleur(''); setDescription(''); setQuantite(''); setErreur(null); }
  function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setFichier(f); setApercu(URL.createObjectURL(f));
  }

  async function envoyer() {
    setErreur(null); setOccupe(true);
    try {
      let chemin: string | null = null;
      if (fichier) {
        if (fichier.size > 20 * 1024 * 1024) throw new Error('Photo trop lourde (20 Mo maximum).');
        const { blob, ext } = await preparerImage(fichier, { max: 1600, qualite: 0.8 });
        chemin = `ateliers/${atelierId}/commandes/${commandeId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await createClient().storage.from('medias').upload(chemin, blob, { contentType: blob.type, cacheControl: '31536000' });
        if (error) throw new Error(error.message.includes('row-level security') || error.message.includes('Bucket not found') ? 'Envoi refusé : exécutez la migration 007 sur Supabase.' : error.message);
      }
      const r = await ajouterElement({ commande_id: commandeId, type: type!, chemin, couleur, description, quantite, origine });
      if (r.error) throw new Error(r.error);
      fermer(); router.refresh();
    } catch (e: any) { setErreur(e?.message ?? 'Envoi impossible. Réessayez.'); }
    finally { setOccupe(false); }
  }

  if (!type) {
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setType('tissu')} className="btn btn-secondary"><Plus size={16} />Ajouter un tissu</button>
        <button type="button" onClick={() => setType('modele')} className="btn btn-secondary"><Shirt size={16} />Ajouter un modèle</button>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-gold-bright/40 bg-gold-bright/5 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><h3 className="font-display text-lg font-bold">{type === 'tissu' ? 'Nouveau tissu' : 'Nouveau modèle'}</h3><button type="button" onClick={fermer} className="btn-icon" aria-label="Fermer"><X size={18} /></button></div>
      <input ref={entree} type="file" accept="image/*" className="sr-only" onChange={choisir} aria-label="Choisir une photo" />
      <button type="button" onClick={() => entree.current?.click()} className="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-surface text-muted hover:bg-surface2">
        {apercu ? <img src={apercu} alt="Aperçu" className="h-full w-full object-cover" /> : <span className="flex flex-col items-center gap-2 text-sm"><Camera size={26} />Prendre ou importer une photo</span>}
      </button>
      <div className="mt-4 space-y-4">
        {type === 'tissu' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="el-coul">Couleur</label><input id="el-coul" className="input" value={couleur} onChange={(e) => setCouleur(e.target.value)} placeholder="Bleu indigo et or" maxLength={40} /></div>
              <div><label className="label" htmlFor="el-qte">Quantité</label><input id="el-qte" className="input" value={quantite} onChange={(e) => setQuantite(e.target.value)} placeholder="6 yards" maxLength={40} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['client', 'atelier'] as const).map((o) => (
                <button key={o} type="button" aria-pressed={origine === o} onClick={() => setOrigine(o)} className={`min-h-11 rounded-xl border px-2 text-sm font-semibold ${origine === o ? 'border-gold-bright bg-gold-bright/15 text-gold' : 'border-line bg-surface'}`}>{ORIGINES[o]}</button>
              ))}
            </div>
          </>
        ) : null}
        <div><label className="label" htmlFor="el-desc">{type === 'tissu' ? 'Description (facultatif)' : 'Instructions particulières'}</label><textarea id="el-desc" rows={2} className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} placeholder={type === 'tissu' ? 'Pagne wax, motif à centrer…' : 'Manches bouffantes, fente côté, longueur au genou…'} /></div>
        {erreur && <p role="alert" className="text-sm text-danger">{erreur}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={fermer} className="btn btn-secondary">Annuler</button>
          <button type="button" onClick={envoyer} disabled={occupe} className="btn btn-primary">{occupe && <Loader2 className="animate-spin" size={16} />}Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
