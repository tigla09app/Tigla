'use client';
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Avatar } from '@/components/Avatar';

export type ClientChoisi = { id: string; prenom: string; nom: string; telephone: string | null; client_principal_id?: string | null };

/** Recherche et sélection d'un client (nom, prénom ou téléphone). */
export function ClientPicker({ valeur, onChoisir }: { valeur: ClientChoisi | null; onChoisir: (c: ClientChoisi | null) => void }) {
  const [q, setQ] = useState('');
  const [resultats, setResultats] = useState<ClientChoisi[]>([]);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    const mots = q.trim().split(/\s+/).map((m) => m.replace(/[,()%*\\"]/g, '')).filter(Boolean);
    if (mots.length === 0) { setResultats([]); return; }
    setCharge(true);
    const t = setTimeout(async () => {
      let req = createClient().from('clients').select('id, prenom, nom, telephone, client_principal_id').is('archive_le', null);
      for (const m of mots) req = req.or(`nom.ilike.%${m}%,prenom.ilike.%${m}%,telephone.ilike.%${m}%`);
      const { data } = await req.order('nom').limit(8);
      setResultats((data as ClientChoisi[]) ?? []); setCharge(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  if (valeur) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
        <Avatar nom={`${valeur.prenom} ${valeur.nom}`} size={40} />
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{valeur.prenom} {valeur.nom}</p><p className="truncate text-sm text-muted">{valeur.telephone ?? 'Sans téléphone'}</p></div>
        <button type="button" onClick={() => onChoisir(null)} className="btn-icon" aria-label="Changer de client"><X size={18} /></button>
      </div>
    );
  }
  return (
    <div className="relative">
      <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-11" placeholder="Rechercher par nom ou téléphone" aria-label="Rechercher un client" autoComplete="off" />
      {q.trim() && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {resultats.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onChoisir(c)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-surface2">
                <Avatar nom={`${c.prenom} ${c.nom}`} size={36} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.prenom} {c.nom}{c.client_principal_id ? ' (proche)' : ''}</span><span className="text-sm text-muted">{c.telephone ?? 'Sans téléphone'}</span></span>
              </button>
            </li>
          ))}
          {!charge && resultats.length === 0 && <li className="px-4 py-3 text-sm text-muted">Aucun client trouvé. Créez-le d’abord depuis la rubrique Clients.</li>}
        </ul>
      )}
    </div>
  );
}
