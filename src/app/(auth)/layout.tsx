import Link from 'next/link';
import { Camera, Ruler, Wallet } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Credit } from '@/components/Credit';
import { LiensLegaux } from '@/components/PublicShell';

const points = [
  { Icon: Ruler, t: 'Les mesures retrouvées en un instant, avec leur historique.' },
  { Icon: Camera, t: 'Chaque tissu et chaque modèle rattaché à la bonne commande.' },
  { Icon: Wallet, t: 'Avances et soldes calculés, sans cahier à relire.' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pagne absolute inset-y-0 right-0 w-10 opacity-90" aria-hidden />
        <svg className="absolute -left-10 bottom-0 h-[60%] w-[120%] opacity-40" viewBox="0 0 600 400" fill="none" aria-hidden>
          <path d="M-20 340C120 340 140 120 300 140S470 330 640 90" stroke="#D9A94D" strokeWidth="2" strokeDasharray="10 12" strokeLinecap="round" />
        </svg>
        <Link href="/" aria-label="Accueil Tiigla"><Logo size={44} tagline /></Link>
        <div className="relative max-w-md pr-10">
          <h1 className="text-4xl font-bold leading-[1.1] xl:text-5xl">Chaque mesure, chaque tissu, chaque délai à sa place.</h1>
          <ul className="mt-10 space-y-5">
            {points.map(({ Icon, t }) => (
              <li key={t} className="flex items-start gap-3.5 text-white/80">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-bright"><Icon size={18} /></span>
                <span className="pt-1.5 text-[15px] leading-snug">{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50"><Credit /></p>
      </aside>
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <ThemeToggle className="absolute right-4 top-4" />
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 inline-block lg:hidden" aria-label="Accueil Tiigla"><Logo size={40} /></Link>
          {children}
          <LiensLegaux className="mt-10 justify-center text-xs text-muted" />
        </div>
      </main>
    </div>
  );
}
