'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Bell, LogOut, Search, Settings } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/UserMenu';
import { Annonces } from '@/components/Annonces';
import { ConfirmForm } from '@/components/ConfirmForm';
import { NAV } from '@/lib/nav';
import { signOut } from '@/app/actions/auth';

type Props = {
  atelier: { nom: string; logoUrl: string | null };
  roleLabel: string;
  planLabel: string;
  nonLues: number;
  estAdmin?: boolean;
  annonces?: { id: string; titre: string; message: string; type: string }[];
  bandeau?: { ton: 'warn' | 'danger'; texte: string } | null;
  user: { nom: string; email: string; photoUrl: string | null };
  children: React.ReactNode;
};

export function AppShell({ atelier, roleLabel, planLabel, nonLues, bandeau, estAdmin, annonces, user, children }: Props) {
  const path = usePathname();
  // Retour visuel immédiat au toucher : la rubrique visée s'allume avant même l'arrivée de la page
  const [attente, setAttente] = useState<string | null>(null);
  useEffect(() => { setAttente(null); }, [path]);
  useEffect(() => {
    if (!attente) return;
    const t = setTimeout(() => setAttente(null), 10000);
    return () => clearTimeout(t);
  }, [attente]);

  const courant = attente ?? path;
  const actif = (href: string) => courant === href || courant.startsWith(href + '/');
  const aller = (href: string) => () => { if (path !== href) setAttente(href); };

  return (
    <div className="min-h-screen">
      {attente && (
        <div className="fixed inset-x-0 top-0 z-[80] h-[3px] overflow-hidden bg-gold-bright/20" role="progressbar" aria-label="Chargement">
          <div className="h-full w-1/3 animate-barre rounded-full bg-gold-bright" />
        </div>
      )}

      {/* Barre latérale : réduite sur tablette, complète sur ordinateur. Espace de l'atelier : pas de logo Tiigla. */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-20 flex-col bg-night text-white md:flex lg:w-72">
        <Link href="/tableau-de-bord" onClick={aller('/tableau-de-bord')} className="mx-3 mb-3 mt-4 flex items-center justify-center gap-3.5 rounded-2xl p-2 hover:bg-white/5 lg:justify-start lg:p-3" aria-label="Accueil de l’atelier">
          <Avatar url={atelier.logoUrl} nom={atelier.nom} size={48} forme="carre" />
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate font-display text-base font-semibold">{atelier.nom}</span>
            <span className="block truncate text-xs text-white/60">{roleLabel} · {planLabel}</span>
          </span>
        </Link>
        <nav className="flex-1 space-y-1 px-3" aria-label="Navigation principale">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} prefetch title={label} onClick={aller(href)} aria-current={actif(href) ? 'page' : undefined}
              className={`relative flex h-12 items-center justify-center gap-3.5 rounded-xl text-[15px] font-medium transition lg:justify-start lg:px-4 ${actif(href) ? 'bg-gold-bright/15 text-gold-bright' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
              {actif(href) && <span className="absolute bottom-3 left-0 top-3 w-1 rounded-r bg-gold-bright" />}
              <Icon size={20} /><span className="hidden lg:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="space-y-1 p-3">
          <Link href="/parametres" title="Paramètres" onClick={aller('/parametres')} aria-current={actif('/parametres') ? 'page' : undefined}
            className={`flex h-12 items-center justify-center gap-3.5 rounded-xl text-[15px] font-medium transition lg:justify-start lg:px-4 ${actif('/parametres') ? 'bg-gold-bright/15 text-gold-bright' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
            <Settings size={20} /><span className="hidden lg:inline">Paramètres</span>
          </Link>
          <div className="flex items-center gap-3 rounded-xl p-2 lg:bg-white/5 lg:p-3">
            <Avatar url={user.photoUrl} nom={user.nom || user.email} size={40} />
            <div className="hidden min-w-0 flex-1 lg:block">
              <p className="truncate text-sm font-semibold">{user.nom || 'Mon compte'}</p>
              <p className="truncate text-xs text-white/55">{user.email}</p>
            </div>
            <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe pour revenir dans votre espace." confirmer="Se déconnecter" ton="normal" className="hidden lg:block">
              <button className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white" aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={18} /></button>
            </ConfirmForm>
          </div>
          <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe pour revenir dans votre espace." confirmer="Se déconnecter" ton="normal" className="lg:hidden">
            <button className="flex h-11 w-full items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={19} /></button>
          </ConfirmForm>
        </div>
      </aside>

      <div className="shell-contenu md:pl-20 lg:pl-72">
        <header className="no-print pt-safe sticky top-0 z-30 border-b border-line bg-canvas/95 md:backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8 lg:px-10">
            <Link href="/tableau-de-bord" onClick={aller('/tableau-de-bord')} className="flex min-w-0 items-center gap-2.5 md:hidden" aria-label="Accueil">
              <Avatar url={atelier.logoUrl} nom={atelier.nom} size={36} forme="carre" />
              <span className="max-w-[11rem] truncate font-display text-base font-semibold">{atelier.nom}</span>
            </Link>
            <form action="/recherche" method="get" role="search" className="relative hidden max-w-md flex-1 md:block">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input name="q" className="input bg-surface2 pl-10" placeholder="Rechercher un client ou une commande" aria-label="Recherche" autoComplete="off" />
            </form>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/recherche" className="btn-icon md:hidden" aria-label="Rechercher"><Search size={19} /></Link>
              <Link href="/notifications" onClick={aller('/notifications')} className="btn-icon relative" aria-label={nonLues > 0 ? `${nonLues} alerte${nonLues > 1 ? 's' : ''} non lue${nonLues > 1 ? 's' : ''}` : 'Alertes'}>
                <Bell size={19} />
                {nonLues > 0 && <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{nonLues > 9 ? '9+' : nonLues}</span>}
              </Link>
              <ThemeToggle />
              <UserMenu nom={user.nom} email={user.email} photoUrl={user.photoUrl} estAdmin={estAdmin} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8 lg:px-10">
          {annonces && annonces.length > 0 && <Annonces annonces={annonces} />}
          {bandeau && <Link href="/abonnement" onClick={aller('/abonnement')} className={`no-print mb-6 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${bandeau.ton === 'danger' ? 'border-danger/30 bg-danger/10 text-danger' : 'border-warn/30 bg-warn/10 text-warn'}`}><span className="flex-1">{bandeau.texte}</span><span className="underline underline-offset-4">Voir les formules</span></Link>}
          {children}
        </main>
      </div>

      {/* Navigation basse sur smartphone */}
      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface md:hidden" aria-label="Navigation principale">
        <ul className="grid grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} prefetch onClick={aller(href)} aria-current={actif(href) ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:bg-surface2 ${actif(href) ? 'text-gold' : 'text-muted'}`}>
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
