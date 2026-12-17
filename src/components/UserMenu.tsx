'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Crown, LifeBuoy, LogOut, Settings, ShieldCheck, Users } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { signOut } from '@/app/actions/auth';
import { ConfirmForm } from '@/components/ConfirmForm';

export function UserMenu({ nom, email, photoUrl, estAdmin = false }: { nom: string; email: string; photoUrl: string | null; estAdmin?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent | TouchEvent) => { if ((e.target as Element | null)?.closest?.('[data-dialogue]')) return; if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false); };
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvert(false); };
    document.addEventListener('mousedown', clic); document.addEventListener('touchstart', clic); document.addEventListener('keydown', touche);
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('touchstart', clic); document.removeEventListener('keydown', touche); };
  }, [ouvert]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-haspopup="menu" aria-expanded={ouvert} aria-label="Mon compte" className="block rounded-full">
        <Avatar url={photoUrl} nom={nom || email} size={40} />
      </button>
      {ouvert && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-64 animate-rise rounded-2xl border border-line bg-surface p-2 shadow-soft">
          <div className="px-3 py-2.5">
            <p className="truncate font-semibold">{nom || 'Mon compte'}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          {estAdmin && <Link href="/admin" role="menuitem" onClick={() => setOuvert(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-gold hover:bg-surface2"><ShieldCheck size={18} />Administration</Link>}
          <Link href="/equipe" role="menuitem" onClick={() => setOuvert(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-surface2"><Users size={18} className="text-muted" />Mon équipe</Link>
          <Link href="/aide" role="menuitem" onClick={() => setOuvert(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-surface2"><LifeBuoy size={18} className="text-muted" />Aide et assistance</Link>
          <Link href="/abonnement" role="menuitem" onClick={() => setOuvert(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-surface2"><Crown size={18} className="text-muted" />Mon abonnement</Link>
          <Link href="/parametres" role="menuitem" onClick={() => setOuvert(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-surface2"><Settings size={18} className="text-muted" />Profil, atelier et photo</Link>
          <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe pour revenir dans votre espace." confirmer="Se déconnecter" ton="normal">
            <button role="menuitem" className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-danger hover:bg-danger/10"><LogOut size={18} />Se déconnecter</button>
          </ConfirmForm>
        </div>
      )}
    </div>
  );
}
