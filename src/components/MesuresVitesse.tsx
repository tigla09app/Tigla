'use client';
import { useState } from 'react';
import { Gauge, Loader2 } from 'lucide-react';

const mediane = (v: number[]) => { const t = [...v].sort((a, b) => a - b); return Math.round(t[Math.floor(t.length / 2)]); };
async function mesurer(url: string, init?: RequestInit, n = 5) {
  await fetch(url, { cache: 'no-store', ...init }).catch(() => null); // 1re requête : connexion, non comptée
  const temps: number[] = [];
  for (let i = 0; i < n; i++) { const t0 = performance.now(); await fetch(url, { cache: 'no-store', ...init }).catch(() => null); temps.push(performance.now() - t0); }
  return mediane(temps);
}

/** Mesure, depuis cet appareil, la vitesse vers le serveur Vercel et vers Supabase. */
export function MesuresVitesse() {
  const [r, setR] = useState<{ vercel: number; supabase: number | null } | null>(null);
  const [occupe, setOccupe] = useState(false);

  async function lancer() {
    setOccupe(true);
    const vercel = await mesurer('/api/ping?simple=1');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const supabase = url && cle ? await mesurer(`${url}/auth/v1/health`, { headers: { apikey: cle } }) : null;
    setR({ vercel, supabase }); setOccupe(false);
  }
  const couleur = (ms: number) => (ms > 300 ? 'text-danger' : ms > 150 ? 'text-warn' : 'text-success');

  return (
    <div className="card mt-4 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold"><Gauge size={16} className="text-gold" />Vitesse depuis cet appareil</p>
      <p className="mt-1 text-muted">Mesure le temps d’un aller-retour entre votre appareil et nos serveurs (valeur médiane sur 5 essais).</p>
      <button onClick={lancer} disabled={occupe} className="btn btn-secondary mt-3 py-2">{occupe && <Loader2 className="animate-spin" size={16} />}Mesurer maintenant</button>
      {r && (
        <dl className="mt-4 space-y-2">
          <div className="flex justify-between gap-3"><dt className="text-muted">Appareil vers Vercel (chaque page passe par là)</dt><dd className={`font-bold ${couleur(r.vercel)}`}>{r.vercel} ms</dd></div>
          {r.supabase !== null && <div className="flex justify-between gap-3"><dt className="text-muted">Appareil vers Supabase (base de données)</dt><dd className={`font-bold ${couleur(r.supabase)}`}>{r.supabase} ms</dd></div>}
          <p className="pt-1 text-xs text-muted">Moins de 150 ms : très bon. Entre 150 et 300 ms : correct. Plus de 300 ms : connexion lente ou serveur éloigné. Envoyez ces valeurs si l’application vous semble lente.</p>
        </dl>
      )}
    </div>
  );
}
