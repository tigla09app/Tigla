import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { getContexte, PLANS, ROLES } from '@/lib/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profil, membre } = await getContexte();
  if (!membre) redirect('/onboarding');
  return (
    <AppShell
      atelier={{ nom: membre.atelier.nom, plan: membre.atelier.plan }}
      roleLabel={ROLES[membre.role] ?? membre.role}
      planLabel={PLANS[membre.atelier.plan] ?? membre.atelier.plan}
      user={{ nom: profil?.nom_complet ?? '', email: user.email ?? '' }}
    >
      {children}
    </AppShell>
  );
}
