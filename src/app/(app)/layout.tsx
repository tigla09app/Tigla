import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { ErreurAtelier } from '@/components/ErreurAtelier';
import { getContexte, PLANS, ROLES } from '@/lib/session';
import { urlAvatar } from '@/lib/medias';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profil, membre, erreur, nonLues } = await getContexte();
  if (erreur) return <ErreurAtelier message={erreur} />;
  if (!membre) redirect('/onboarding');
  return (
    <AppShell
      atelier={{ nom: membre.atelier.nom, logoUrl: urlAvatar(membre.atelier.logo_path) }}
      roleLabel={ROLES[membre.role] ?? membre.role}
      nonLues={nonLues}
      planLabel={PLANS[membre.atelier.plan] ?? membre.atelier.plan}
      user={{ nom: profil?.nom_complet ?? '', email: user.email ?? '', photoUrl: urlAvatar(profil?.photo_path) }}
    >
      {children}
    </AppShell>
  );
}
