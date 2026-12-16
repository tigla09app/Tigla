'use client';
import { useEffect, useState } from 'react';
import { Info, Megaphone, Wrench, X } from 'lucide-react';

type Annonce = { id: string; titre: string; message: string; type: string };

/** Annonces de la plateforme (maintenance, nouveautés) : l'utilisateur peut les fermer. */
export function Annonces({ annonces }: { annonces: Annonce[] }) {
  const [vues, setVues] = useState<string[] | null>(null);
  useEffect(() => { try { setVues(annonces.filter((a) => localStorage.getItem(`tigla-annonce-${a.id}`) === '1').map((a) => a.id)); } catch { setVues([]); } }, [annonces]);
  if (vues === null) return null;
  const visibles = annonces.filter((a) => !vues.includes(a.id)).slice(0, 2);
  if (!visibles.length) return null;

  function fermer(id: string) { try { localStorage.setItem(`tigla-annonce-${id}`, '1'); } catch {} setVues((v) => [...(v ?? []), id]); }
  return (
    <div className="no-print mb-6 space-y-3">
      {visibles.map((a) => {
        const I = a.type === 'maintenance' ? Wrench : a.type === 'nouveaute' ? Megaphone : Info;
        const style = a.type === 'maintenance' ? 'border-warn/30 bg-warn/10 text-warn' : 'border-indigo/20 bg-indigo-soft text-indigo';
        return (
          <div key={a.id} role="status" className={`flex items-start gap-3 rounded-2xl border p-4 ${style}`}>
            <I size={20} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1"><p className="font-semibold">{a.titre}</p><p className="mt-0.5 text-sm opacity-90">{a.message}</p></div>
            <button type="button" onClick={() => fermer(a.id)} aria-label="Fermer l’annonce" className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"><X size={17} /></button>
          </div>
        );
      })}
    </div>
  );
}
