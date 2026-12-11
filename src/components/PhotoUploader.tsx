'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { createClient } from '@/lib/supabase/client';
import { preparerImage } from '@/lib/image';
import { definirPhoto, retirerPhoto } from '@/app/actions/medias';
import { useDialogues } from '@/components/Dialogues';

type Props = { cible: 'profil' | 'atelier'; proprietaireId: string; nom: string; url: string | null; modifiable?: boolean };

/** Ajout, changement ou retrait d'une photo de profil (cible = profil) ou du logo de l'atelier (cible = atelier). */
export function PhotoUploader({ cible, proprietaireId, nom, url, modifiable = true }: Props) {
  const entree = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { confirmer, toast } = useDialogues();
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const logo = cible === 'atelier';

  async function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    e.target.value = '';
    if (!fichier) return;
    setErreur(null); setOccupe(true);
    try {
      if (fichier.size > 15 * 1024 * 1024) throw new Error('Photo trop lourde (15 Mo maximum).');
      const { blob, ext } = await preparerImage(fichier, { max: 512, carre: true, qualite: 0.85 });
      const chemin = `${logo ? 'ateliers' : 'profils'}/${proprietaireId}/${logo ? 'logo' : 'photo'}-${Date.now()}.${ext}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from('avatars').upload(chemin, blob, { contentType: blob.type, cacheControl: '31536000' });
      if (error) throw new Error(error.message.includes('row-level security') ? 'Envoi refusé : exécutez la migration 006 sur Supabase.' : error.message);
      const r = await definirPhoto(cible, chemin);
      if (r.error) throw new Error(r.error);
      toast('succes', logo ? 'Logo enregistré.' : 'Photo enregistrée.');
      router.refresh();
    } catch (err: any) {
      setErreur(err?.message ?? 'Envoi impossible. Réessayez.');
    } finally { setOccupe(false); }
  }

  async function retirer() {
    if (!(await confirmer({ titre: logo ? 'Retirer le logo ?' : 'Retirer la photo ?', message: 'Les initiales seront affichées à la place.', confirmer: 'Retirer' }))) return;
    setErreur(null); setOccupe(true);
    const r = await retirerPhoto(cible);
    if (r.error) setErreur(r.error); else { toast('succes', logo ? 'Logo retiré.' : 'Photo retirée.'); router.refresh(); }
    setOccupe(false);
  }

  return (
    <div className="flex items-center gap-5">
      <div className="relative">
        <Avatar url={url} nom={nom} size={88} forme={logo ? 'carre' : 'rond'} />
        {occupe && <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-night/60 text-white"><Loader2 className="animate-spin" size={24} /></span>}
      </div>
      <div className="min-w-0">
        <p className="font-semibold">{logo ? 'Logo de l’atelier' : 'Photo de profil'}</p>
        <p className="mb-3 text-sm text-muted">{logo ? 'Il remplace les initiales dans votre espace.' : 'Visible dans votre espace de travail.'}</p>
        {modifiable ? (
          <div className="flex flex-wrap gap-2">
            <input ref={entree} type="file" accept="image/*" className="sr-only" onChange={choisir} aria-label={logo ? 'Choisir un logo' : 'Choisir une photo'} />
            <button type="button" disabled={occupe} onClick={() => entree.current?.click()} className="btn btn-secondary py-2"><Camera size={16} />{url ? 'Changer' : logo ? 'Ajouter un logo' : 'Ajouter une photo'}</button>
            {url && <button type="button" disabled={occupe} onClick={retirer} className="btn btn-ghost py-2"><Trash2 size={16} />Retirer</button>}
          </div>
        ) : <p className="text-sm text-muted">Seuls le responsable et les gestionnaires peuvent modifier le logo.</p>}
        {erreur && <p role="alert" className="mt-2 text-sm text-danger">{erreur}</p>}
      </div>
    </div>
  );
}
