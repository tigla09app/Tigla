import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, CheckCircle2, Circle, Scissors, UserPlus, Wallet } from 'lucide-react';
import { getContexte } from '@/lib/session';

export const metadata: Metadata = { title: 'Tableau de bord' };

function salutation() {
  const h = (new Date().getUTCHours()); // Ouagadougou = UTC
  return h < 18 ? 'Bonjour' : 'Bonsoir';
}

export default async function Page() {
  const { supabase, profil, membre } = await getContexte();
  const { count: nbClients } = await supabase.from('clients').select('id', { count: 'exact', head: true })
    .eq('atelier_id', membre!.atelier.id).is('client_principal_id', null).is('archive_le', null);
  const clients = nbClients ?? 0;
  const { count: nbMesures } = await supabase.from('fiches_mesures').select('id', { count: 'exact', head: true }).eq('atelier_id', membre!.atelier.id);
  const mesures = nbMesures ?? 0;
  const prenom = (profil?.nom_complet ?? '').split(' ')[0];
  const stats = [
    { l: 'Clients', v: String(clients) },
    { l: 'Nouvelles commandes', v: '0' },
    { l: 'En cours', v: '0' },
    { l: 'Prêtes', v: '0' },
    { l: 'En retard', v: '0', alerte: true },
    { l: 'Soldes à encaisser', v: '0 FCFA' },
  ];
  const etapes = [
    { t: 'Ouvrir votre atelier', ok: true },
    { t: 'Ajouter votre premier client', ok: clients > 0 },
    { t: 'Enregistrer des mesures', ok: mesures > 0 },
    { t: 'Créer votre première commande', ok: false, v: 'V4' },
    { t: 'Enregistrer une avance', ok: false, v: 'V5' },
  ];
  const actions = [
    { l: 'Nouveau client', Icon: UserPlus, href: '/clients/nouveau' }, { l: 'Nouvelle commande', Icon: Scissors },
    { l: 'Saisir un paiement', Icon: Wallet }, { l: 'Calendrier', Icon: Calendar },
  ];

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold md:text-4xl">{salutation()}{prenom ? `, ${prenom}` : ''}</h1>
        <p className="mt-2 text-muted">Voici l’état de {membre?.atelier.nom}.</p>
      </div>

      <section aria-label="Synthèse" className="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.l} className="bg-surface p-5">
            <p className={`font-display text-2xl font-bold sm:text-3xl ${s.alerte ? 'text-danger' : ''}`}>{s.v}</p>
            <p className="mt-1 text-sm text-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map(({ l, Icon, href }: any) => href
          ? <Link key={l} href={href} className="btn btn-primary"><Icon size={17} />{l}</Link>
          : <button key={l} disabled title="Disponible dans une prochaine étape" className="btn btn-secondary"><Icon size={17} />{l}</button>)}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Mes urgences</h2>
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-success"><CheckCircle2 size={24} /></span>
            <p className="mt-4 font-semibold">Rien d’urgent pour le moment</p>
            <p className="mt-1 max-w-sm text-sm text-muted">Les livraisons imminentes, les retards et les essayages à préparer apparaîtront ici dès vos premières commandes.</p>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Prise en main</h2>
          <p className="mt-1 text-sm text-muted">Les étapes pour faire vivre votre atelier sur TIGLA.</p>
          <ol className="mt-5 space-y-3.5">
            {etapes.map((e) => (
              <li key={e.t} className="flex items-center gap-3 text-[15px]">
                {e.ok ? <CheckCircle2 size={20} className="shrink-0 text-success" /> : <Circle size={20} className="shrink-0 text-line" />}
                <span className={e.ok ? 'text-muted line-through' : ''}>{e.t}</span>
                {e.v && <span className="badge ml-auto bg-surface2 text-muted">{e.v}</span>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
