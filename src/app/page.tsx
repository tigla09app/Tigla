import Link from 'next/link';
import { Bell, CalendarDays, Camera, Check, Ruler, ShieldCheck, Smartphone, Users, Wallet } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Credit } from '@/components/Credit';

const etapes = ['Nouvelle', 'Confection', 'Essayage', 'Prête', 'Livrée'];

const atouts = [
  { Icon: Users, t: 'Clients et familles', d: 'Une fiche par client, avec conjoint, enfants et proches reliés au même payeur.' },
  { Icon: Ruler, t: 'Mesures historisées', d: 'Poitrine, taille, bassin, manches… retrouvées à chaque nouvelle commande.' },
  { Icon: Camera, t: 'Tissus et modèles', d: 'Photographiez le pagne et le modèle : ils restent liés à la bonne commande.' },
  { Icon: CalendarDays, t: 'Délais maîtrisés', d: 'Le calendrier vous prévient avant de promettre une date sur une journée déjà pleine.' },
  { Icon: Wallet, t: 'Paiements suivis', d: 'Avances, versements et solde restant calculé automatiquement.' },
  { Icon: Bell, t: 'Rappels utiles', d: 'Essayages, livraisons et soldes à encaisser, directement sur votre téléphone.' },
];

export default function Accueil() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-5 sm:h-20 sm:flex-row sm:justify-between sm:py-0">
        <Logo size={38} />
        <nav className="flex items-center gap-2" aria-label="Accès">
          <ThemeToggle />
          <Link href="/connexion" className="btn btn-ghost">Connexion</Link>
          <Link href="/inscription" className="btn btn-primary">Créer mon atelier</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
        <div className="text-center sm:text-left">
          <h1 className="text-[2.6rem] font-bold leading-[1.05] sm:text-6xl">Votre atelier, du premier mètre au dernier solde.</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted sm:mx-0">TIGLA réunit vos clients, leurs mesures, les tissus, les commandes, les délais et les paiements. Fini les cahiers éparpillés et les tissus sans propriétaire.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3 sm:justify-start">
            <Link href="/inscription" className="btn btn-primary px-6 py-3.5 text-base">Ouvrir mon atelier</Link>
            <Link href="/connexion" className="btn btn-secondary px-6 py-3.5 text-base">J’ai déjà un compte</Link>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted sm:justify-start">
            <li className="flex items-center gap-2"><Smartphone size={16} className="text-gold" />Smartphone, tablette, ordinateur</li>
            <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-gold" />Données privées par atelier</li>
          </ul>
        </div>

        {/* La fiche de commande : l’objet central du métier */}
        <div className="relative mx-auto w-full max-w-md animate-rise">
          <div className="card overflow-hidden">
            <div className="pagne flex h-36 items-end p-4">
              <span className="badge bg-night/85 text-gold-bright backdrop-blur">Tissu apporté par la cliente</span>
            </div>
            <div className="p-5">
              <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
                <div>
                  <p className="font-display text-xl font-bold">Robe de cérémonie</p>
                  <p className="text-sm text-muted">Mariam Sawadogo · Réf. TG-0142</p>
                </div>
                <span className="badge bg-danger/15 text-danger">Livraison samedi</span>
              </div>
              <ol className="mt-5 flex items-center" aria-label="Avancement">
                {etapes.map((e, i) => (
                  <li key={e} className="flex flex-1 items-center last:flex-none">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${i < 3 ? 'bg-gold-bright text-night' : 'bg-surface2 text-muted'}`} title={e}>{i < 2 ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
                    {i < etapes.length - 1 && <span className={`mx-1 h-0.5 flex-1 rounded ${i < 2 ? 'bg-gold-bright' : 'bg-line'}`} />}
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-center text-sm font-medium sm:text-left">En attente d’essayage</p>
              <dl className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-line text-center">
                {[['Prix', '35 000'], ['Avance', '20 000'], ['Solde', '15 000']].map(([k, v]) => (
                  <div key={k} className="bg-surface2 px-2 py-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-display font-bold">{v} <span className="text-[10px] font-medium text-muted">FCFA</span></dd></div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="mx-auto max-w-2xl text-center text-3xl font-bold sm:text-4xl">Tout ce qu’un atelier doit garder en tête, enfin rangé.</h2>
          <div className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {atouts.map(({ Icon, t, d }) => (
              <div key={t} className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-soft text-indigo"><Icon size={21} /></span>
                <div><h3 className="text-lg font-semibold">{t}</h3><p className="mt-1 text-[15px] text-muted">{d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-night text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-5 py-10 text-center sm:flex-row sm:text-left">
          <Logo size={34} />
          <p className="text-sm text-white/60">© 2026 TIGLA · <Credit /></p>
        </div>
      </footer>
    </div>
  );
}
