'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Search, Settings } from 'lucide-react';
import { Logo, LogoMark } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NAV } from '@/lib/nav';
import { signOut } from '@/app/actions/auth';

type Props = {
  atelier: { nom: string; plan: string };
  roleLabel: string;
  planLabel: string;
  user: { nom: string; email: string };
  children: React.ReactNode;
};

const initiales = (nom: string) => nom.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || 'T';

export function AppShell({ atelier, roleLabel, planLabel, user, children }: Props) {
  const path = usePathname();
  const actif = (href: string) => path === href || path.startsWith(href + '/');

  return (
    <div className="min-h-screen">
      {/* Barre latérale : réduite sur tablette, complète sur ordinateur */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col bg-night text-white md:flex lg:w-72">
        <div className="flex h-20 items-center justify-center px-4 lg:justify-start lg:px-6">
          <Link href="/tableau-de-bord" aria-label="Accueil"><span className="hidden lg:block"><Logo size={38} /></span><span className="lg:hidden"><LogoMark size={40} /></span></Link>
        </div>
        <div className="mx-4 mb-4 hidden rounded-2xl bg-white/5 p-4 lg:block">
          <p className="truncate font-display text-base font-semibold">{atelier.nom}</p>
          <p className="mt-0.5 text-xs text-white/60">{roleLabel} · Formule {planLabel}</p>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Navigation principale">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} title={label} aria-current={actif(href) ? 'page' : undefined}
              className={`relative flex h-12 items-center justify-center gap-3.5 rounded-xl text-[15px] font-medium transition lg:justify-start lg:px-4 ${actif(href) ? 'bg-gold-bright/15 text-gold-bright' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
              {actif(href) && <span className="absolute left-0 top-3 bottom-3 w-1 rounded-r bg-gold-bright" />}
              <Icon size={20} /><span className="hidden lg:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="space-y-1 p-3">
          <Link href="/parametres" title="Paramètres" aria-current={actif('/parametres') ? 'page' : undefined}
            className={`flex h-12 items-center justify-center gap-3.5 rounded-xl text-[15px] font-medium transition lg:justify-start lg:px-4 ${actif('/parametres') ? 'bg-gold-bright/15 text-gold-bright' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
            <Settings size={20} /><span className="hidden lg:inline">Paramètres</span>
          </Link>
          <div className="flex items-center gap-3 rounded-xl p-2 lg:bg-white/5 lg:p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-gold-bright to-gold text-sm font-bold text-night">{initiales(user.nom || user.email)}</span>
            <div className="hidden min-w-0 flex-1 lg:block">
              <p className="truncate text-sm font-semibold">{user.nom || 'Mon compte'}</p>
              <p className="truncate text-xs text-white/55">{user.email}</p>
            </div>
            <form action={signOut} className="hidden lg:block">
              <button className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white" aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={18} /></button>
            </form>
          </div>
          <form action={signOut} className="lg:hidden">
            <button className="flex h-11 w-full items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={19} /></button>
          </form>
        </div>
      </aside>

      <div className="md:pl-20 lg:pl-72">
        <header className="pt-safe sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8 lg:px-10">
            <Link href="/tableau-de-bord" className="flex items-center gap-2.5 md:hidden" aria-label="Accueil"><LogoMark size={34} /><span className="max-w-[9rem] truncate font-display text-base font-semibold">{atelier.nom}</span></Link>
            <form action="/clients" method="get" role="search" className="relative hidden max-w-md flex-1 md:block">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input name="q" className="input bg-surface2 pl-10" placeholder="Rechercher un client (nom, téléphone)" aria-label="Rechercher un client" autoComplete="off" />
            </form>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              <Link href="/parametres" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-b from-gold-bright to-gold text-sm font-bold text-night md:hidden" aria-label="Mon profil">{initiales(user.nom || user.email)}</Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8 lg:px-10">{children}</main>
      </div>

      {/* Navigation basse sur smartphone */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md md:hidden" aria-label="Navigation principale">
        <ul className="grid grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={actif(href) ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${actif(href) ? 'text-gold' : 'text-muted'}`}>
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition ${actif(href) ? 'bg-gold-bright/20' : ''}`}><Icon size={20} /></span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
