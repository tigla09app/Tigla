import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { MesuresVitesse } from '@/components/MesuresVitesse';
import { GenerateurCles } from '@/components/GenerateurCles';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Diagnostic', robots: { index: false } };

function conseil(msg: string, code?: string) {
  const m = msg.toLowerCase();
  if (code === '42501' || m.includes('permission denied')) return 'Droits d’accès manquants : exécutez le script 005_correctif_droits_et_atelier.sql (puis, si besoin, la migration de cette table) dans le SQL Editor de Supabase.';
  if (code === '42P01' || code === 'PGRST205' || m.includes('does not exist') || m.includes('could not find the table')) return 'Cette table n’existe pas encore : exécutez la migration SQL correspondante (001 à 004), dans l’ordre.';
  return 'Erreur inattendue : envoyez-moi cette ligne telle quelle.';
}

export default async function Page() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion');

  const tables: [string, string][] = [
    ['profils', 'Profils (001)'], ['ateliers', 'Ateliers (001)'], ['membres_atelier', 'Membres d’atelier (001)'],
    ['clients', 'Clients (003)'], ['fiches_mesures', 'Fiches de mesures (004)'], ['commandes', 'Commandes (007)'], ['paiements', 'Paiements (008)'], ['notifications', 'Notifications (010)'],
  ];
  // Mesure de vitesse : durée d'une requête depuis le serveur Vercel vers Supabase
  const mesures: number[] = [];
  const requete = async () => { const t0 = Date.now(); await supabase.from('profils').select('id', { head: true, count: 'exact' }).eq('id', user.id); return Date.now() - t0; };
  const premiere = await requete();                       // 1re requête : ouverture de la connexion
  for (let i = 0; i < 5; i++) mesures.push(await requete());
  const vitesse = [...mesures].sort((x, y) => x - y)[2];  // médiane des 5 suivantes
  const idVercel = headers().get('x-vercel-id') ?? '';
  const partiesVercel = idVercel.split('::').filter(Boolean);
  const regionVercel = partiesVercel.length >= 3 ? partiesVercel[1] : partiesVercel[0] ?? 'inconnue'; // format : région d’entrée::région de la fonction::identifiant

  const resultats = await Promise.all(tables.map(async ([t, label]) => {
    const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true });
    return { label, ok: !error, count, message: error?.message, code: error?.code };
  }));
  const { data: membre, error: erreurMembre } = await supabase.from('membres_atelier')
    .select('role, actif, atelier:ateliers(nom)').eq('user_id', user?.id ?? '').limit(1).maybeSingle();

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <Logo size={38} />
      <h1 className="mt-8 text-3xl font-bold">Diagnostic</h1>
      <p className="mt-2 text-muted">Cette page vérifie que l’application peut lire chaque table de la base. Connecté en tant que {user?.email}.</p>

      <div className="card mt-6 p-4 text-sm">
        <p className="font-semibold">Vitesse du serveur</p>
        <p className="mt-1 text-muted">Une requête de Vercel vers Supabase prend <strong className={vitesse > 150 ? 'text-danger' : vitesse > 60 ? 'text-warn' : 'text-success'}>{vitesse} ms</strong> en régime normal (médiane) et {premiere} ms pour la toute première, qui ouvre la connexion. Région du serveur Vercel : <strong>{regionVercel}</strong>.</p>
        <p className="mt-1 text-xs text-muted">Moins de 60 ms : excellent. Plus de 150 ms en régime normal : le serveur Vercel est probablement trop loin de Supabase. Une première requête lente est normale (réveil du serveur).</p>
      </div>

      <MesuresVitesse />

      <ul className="card mt-6 divide-y divide-line">
        {resultats.map((r) => (
          <li key={r.label} className="flex items-start gap-3 p-4">
            {r.ok ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" /> : <XCircle size={20} className="mt-0.5 shrink-0 text-danger" />}
            <div className="min-w-0">
              <p className="font-semibold">{r.label}</p>
              {r.ok ? <p className="text-sm text-muted">Lecture possible ({r.count ?? 0} ligne{(r.count ?? 0) > 1 ? 's' : ''} visible{(r.count ?? 0) > 1 ? 's' : ''})</p>
                : <><p className="break-words text-sm text-danger">{r.message}</p><p className="mt-1 text-sm text-muted">{conseil(r.message ?? '', r.code)}</p></>}
            </div>
          </li>
        ))}
      </ul>

      <div className="card mt-4 p-4 text-sm">
        <p className="font-semibold">Votre atelier</p>
        {erreurMembre ? <p className="mt-1 text-danger">{erreurMembre.message}</p>
          : membre ? <p className="mt-1 text-muted">Trouvé : « {(membre as any).atelier?.nom ?? 'nom illisible'} » · rôle {membre.role}</p>
          : <p className="mt-1 text-muted">Aucun atelier rattaché à ce compte.</p>}
      </div>

      <GenerateurCles />

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/tableau-de-bord" className="btn btn-primary">Retour à l’application</Link>
        <Link href="/diagnostic" className="btn btn-secondary">Relancer le diagnostic</Link>
      </div>
    </div>
  );
}
