import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Bell, CalendarClock, CheckCheck, Shirt, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { ouvrirNotification, toutMarquerLu } from '@/app/actions/notifications';

export const metadata: Metadata = { title: 'Alertes' };

const icone = (type: string) => type === 'retard' ? { I: AlertTriangle, c: 'bg-danger/15 text-danger' } : type === 'solde' ? { I: Wallet, c: 'bg-success/15 text-success' } : type.startsWith('essayage') ? { I: Shirt, c: 'bg-indigo-soft text-indigo' } : { I: CalendarClock, c: 'bg-gold-bright/20 text-gold' };

function ilYA(iso: string) {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
  const j = Math.round(min / 1440);
  return j === 1 ? 'hier' : `il y a ${j} jours`;
}

export default async function Page() {
  const { supabase, user } = await getContexte();
  const { data, error } = await supabase.from('notifications').select('id, type, titre, message, lue_le, cree_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(60);
  const alertes = data ?? [];
  const nonLues = alertes.filter((a) => !a.lue_le).length;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Alertes</h1>
          <p className="mt-2 max-w-2xl text-muted">Rappels de livraison, essayages, retards et soldes à encaisser.</p>
        </div>
        <div className="flex gap-2">
          {nonLues > 0 && <form action={toutMarquerLu}><button className="btn btn-secondary"><CheckCheck size={17} />Tout marquer comme lu</button></form>}
          <Link href="/parametres" className="btn btn-ghost">Réglages</Link>
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger les alertes. Vérifiez que la migration 010 a bien été exécutée sur Supabase.</p>}

      {alertes.length === 0 && !error ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-soft text-indigo"><Bell size={26} /></span>
          <h2 className="mt-5 text-xl font-bold">Aucune alerte pour le moment</h2>
          <p className="mt-2 max-w-sm text-muted">Chaque matin, Tiigla vous prévient des livraisons à venir, des retards et des essayages. Activez aussi les notifications sur votre téléphone dans les réglages.</p>
          <Link href="/parametres" className="btn btn-primary mt-6">Régler mes notifications</Link>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {alertes.map((a) => {
            const { I, c } = icone(a.type);
            return (
              <li key={a.id}>
                <form action={ouvrirNotification}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className={`flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-surface2 sm:px-5 ${a.lue_le ? '' : 'bg-gold-bright/5'}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c}`}><I size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className={`block truncate ${a.lue_le ? 'font-medium' : 'font-bold'}`}>{a.titre}</span>{!a.lue_le && <span className="h-2 w-2 shrink-0 rounded-full bg-danger" aria-label="Non lue" />}</span>
                      <span className="mt-0.5 block text-sm text-muted">{a.message}</span>
                      <span className="mt-1 block text-xs text-muted">{ilYA(a.cree_le)}</span>
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
