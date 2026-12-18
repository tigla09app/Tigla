'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Building2, CreditCard, History, LifeBuoy, LogOut, Mail, Megaphone, Settings, ShieldCheck, Sliders, Users, ArrowLeftRight } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ConfirmForm } from '@/components/ConfirmForm';
import { signOut } from '@/app/actions/auth';

const LIENS = [
  { href: '/admin', label: 'Vue d’ensemble', icon: BarChart3, exact: true },
  { href: '/admin/ateliers', label: 'Ateliers', icon: Building2 },
  { href: '/admin/abonnements', label: 'Abonnements', icon: CreditCard },
  { href: '/admin/formules', label: 'Formules', icon: Sliders },
  { href: '/admin/annonces', label: 'Annonces', icon: Megaphone },
  { href: '/admin/assistance', label: 'Assistance', icon: LifeBuoy },
  { href: '/admin/messages', label: 'Messages', icon: Mail },
  { href: '/admin/journal', label: 'Journal', icon: History },
  { href: '/admin/equipe', label: 'Équipe', icon: Users },
  { href: '/admin/reglages', label: 'Réglages', icon: Settings },
];

export function AdminShell({ email, role, aUnAtelier, children }: { email: string; role: string; aUnAtelier: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const actif = (l: (typeof LIENS)[number]) => (l.exact ? path === l.href : path === l.href || path.startsWith(l.href + '/'));
  return (
    <div className="min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-night text-white lg:flex">
        <div className="p-5"><Logo size={36} /><p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-gold-bright"><ShieldCheck size={14} />Administration de la plateforme</p></div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Administration">
          {LIENS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={actif(l) ? 'page' : undefined} className={`flex h-11 items-center gap-3 rounded-xl px-4 text-[15px] font-medium transition ${actif(l) ? 'bg-gold-bright/15 text-gold-bright' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}><l.icon size={19} />{l.label}</Link>
          ))}
        </nav>
        <div className="space-y-1 p-3">
          {aUnAtelier && <Link href="/tableau-de-bord" className="flex h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium text-white/65 hover:bg-white/5 hover:text-white"><ArrowLeftRight size={18} />Mon atelier</Link>}
          <div className="rounded-xl bg-white/5 p-3"><p className="truncate text-sm font-semibold">{email}</p><p className="text-xs text-white/55">{role === 'administrateur' ? 'Administrateur' : 'Support'}</p></div>
          <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe." confirmer="Se déconnecter" ton="normal">
            <button className="flex h-11 w-full items-center gap-3 rounded-xl px-4 text-sm font-medium text-white/65 hover:bg-white/5 hover:text-white"><LogOut size={18} />Se déconnecter</button>
          </ConfirmForm>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="no-print pt-safe sticky top-0 z-30 border-b border-line bg-canvas/95">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-10">
            <span className="flex items-center gap-2 font-display font-semibold lg:hidden"><ShieldCheck size={18} className="text-gold" />Administration</span>
            <span className="hidden text-sm text-muted lg:block">Connecté en tant que <strong className="text-ink">{email}</strong></span>
            <div className="flex items-center gap-1">
              {aUnAtelier && <Link href="/tableau-de-bord" className="btn btn-ghost py-2 lg:hidden">Mon atelier</Link>}
              <ThemeToggle />
              <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe." confirmer="Se déconnecter" ton="normal" className="lg:hidden"><button className="btn-icon" aria-label="Se déconnecter"><LogOut size={19} /></button></ConfirmForm>
            </div>
          </div>
          <nav className="-mb-px flex gap-1 overflow-x-auto border-t border-line px-3 lg:hidden" aria-label="Administration">
            {LIENS.map((l) => <Link key={l.href} href={l.href} className={`shrink-0 border-b-2 px-3 py-3 text-sm font-semibold ${actif(l) ? 'border-gold-bright text-gold' : 'border-transparent text-muted'}`}>{l.label}</Link>)}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 md:px-8 lg:px-10 lg:pt-8">{children}</main>
      </div>
    </div>
  );
}
