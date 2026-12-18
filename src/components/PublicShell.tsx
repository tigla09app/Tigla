import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Credit } from '@/components/Credit';

export function LiensLegaux({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={`flex flex-wrap gap-x-5 gap-y-2 text-sm ${className}`}>
      <Link href="/confidentialite" className="hover:underline">Politique de confidentialité</Link>
      <Link href="/conditions" className="hover:underline">Conditions d’utilisation</Link>
      <Link href="/contact" className="hover:underline">Contact</Link>
    </nav>
  );
}

/** Cadre commun des pages publiques : contact, confidentialité, conditions. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label="Accueil Tiigla"><Logo size={38} /></Link>
        <nav className="flex items-center gap-2" aria-label="Accès">
          <ThemeToggle />
          <Link href="/contact" className="btn btn-ghost hidden sm:inline-flex">Contact</Link>
          <Link href="/connexion" className="btn btn-primary">Connexion</Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 bg-night text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-9 text-center sm:flex-row sm:text-left">
          <Logo size={32} />
          <LiensLegaux className="justify-center text-white/70" />
          <p className="text-sm text-white/60">© 2026 Tiigla · <Credit /></p>
        </div>
      </footer>
    </div>
  );
}
