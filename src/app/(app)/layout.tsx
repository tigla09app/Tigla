import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { ErreurAtelier } from '@/components/ErreurAtelier';
import { getContexte, PLANS, ROLES } from '@/lib/session';
import { urlAvatar } from '@/lib/medias';
import { bandeauAbonnement } from '@/lib/abonnement';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profil, membre, erreur, nonLues, droits } = await getContexte();
  if (erreur) return <ErreurAtelier message={erreur} />;
  if (!membre) redirect('/onboarding');
  return (
    <AppShell
      atelier={{ nom: membre.atelier.nom, logoUrl: urlAvatar(membre.atelier.logo_path) }}
      roleLabel={ROLES[membre.role] ?? membre.role}
      nonLues={nonLues}
      planLabel={droits.formule?.nom ?? PLANS[membre.atelier.plan] ?? membre.atelier.plan}
      bandeau={bandeauAbonnement(droits)}
      user={{ nom: profil?.nom_complet ?? '', email: user.email ?? '', photoUrl: urlAvatar(profil?.photo_path) }}
    >
      {children}
    </AppShell>
  );
}
