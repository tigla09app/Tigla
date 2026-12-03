import { CalendarDays, LayoutDashboard, Scissors, Users, Wallet, type LucideIcon } from 'lucide-react';

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: '/tableau-de-bord', label: 'Accueil', icon: LayoutDashboard },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/commandes', label: 'Commandes', icon: Scissors },
  { href: '/calendrier', label: 'Calendrier', icon: CalendarDays },
  { href: '/paiements', label: 'Paiements', icon: Wallet },
];
