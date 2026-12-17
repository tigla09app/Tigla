'use client';
import { useState } from 'react';
import { Copy, KeyRound } from 'lucide-react';

const b64u = (octets: Uint8Array) => btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Génère les clés VAPID dans votre navigateur : rien n'est envoyé ni enregistré. */
export function GenerateurCles() {
  const [cles, setCles] = useState<{ pub: string; priv: string } | null>(null);
  const [copie, setCopie] = useState('');

  async function generer() {
    const paire = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', paire.privateKey);
    const brut = new Uint8Array([4, ...dec(jwk.x!), ...dec(jwk.y!)]);
    setCles({ pub: b64u(brut), priv: jwk.d! });
  }
  async function copier(t: string, id: string) { await navigator.clipboard.writeText(t); setCopie(id); setTimeout(() => setCopie(''), 1500); }

  return (
    <div className="card mt-6 p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={18} className="text-gold" />Outil : clés des notifications push</h2>
      <p className="mt-1 text-sm text-muted">À utiliser une seule fois, pour la configuration des notifications. Les clés sont créées dans votre navigateur ; rien n’est envoyé ni enregistré par Tiigla.</p>
      <button onClick={generer} className="btn btn-secondary mt-4">Générer une paire de clés</button>
      {cles && (
        <div className="mt-4 space-y-4">
          {[['pub', 'Clé publique (Vercel et Supabase)', cles.pub], ['priv', 'Clé privée (Supabase uniquement, secrète)', cles.priv]].map(([id, label, valeur]) => (
            <div key={id}>
              <p className="mb-1 text-sm font-semibold">{label}</p>
              <div className="flex gap-2"><input readOnly value={valeur} className="input font-mono text-xs" onFocus={(e) => e.currentTarget.select()} /><button onClick={() => copier(valeur, id)} className="btn btn-secondary shrink-0" aria-label="Copier"><Copy size={16} />{copie === id ? 'Copié' : ''}</button></div>
            </div>
          ))}
          <p className="rounded-xl bg-warn/10 p-3 text-sm text-warn">Copiez ces deux valeurs dans un endroit sûr maintenant : elles ne seront plus affichées. Ne publiez jamais la clé privée, ni sur GitHub, ni dans Vercel.</p>
        </div>
      )}
    </div>
  );
}
