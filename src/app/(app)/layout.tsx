import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { ErreurAtelier } from '@/components/ErreurAtelier';
import { Suspendu } from '@/components/Suspendu';
import { getContexte, PLANS, ROLES } from '@/lib/session';
import { urlAvatar } from '@/lib/medias';
import { bandeauAbonnement } from '@/lib/abonnement';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profil, membre, erreur, nonLues, droits, estAdmin, annonces } = await getContexte();
  if (erreur) return <ErreurAtelier message={erreur} />;
  if (!membre) redirect(estAdmin ? '/admin' : '/onboarding');
  if (membre.atelier.statut === 'suspendu') {
    const [{ data: at }, { data: params }] = await Promise.all([
      supabase.from('ateliers').select('motif_suspension').eq('id', membre.atelier.id).maybeSingle(),
      supabase.from('parametres_plateforme').select('cle, valeur'),
    ]);
    return <Suspendu motif={(at as any)?.motif_suspension} contact={Object.fromEntries((params ?? []).map((r: any) => [r.cle, r.valeur ?? '']))} />;
  }
  return (
    <AppShell
      atelier={{ nom: membre.atelier.nom, logoUrl: urlAvatar(membre.atelier.logo_path) }}
      roleLabel={ROLES[membre.role] ?? membre.role}
      nonLues={nonLues}
      estAdmin={estAdmin}
      annonces={annonces}
      planLabel={droits.formule?.nom ?? PLANS[membre.atelier.plan] ?? membre.atelier.plan}
      bandeau={bandeauAbonnement(droits)}
      user={{ nom: profil?.nom_complet ?? '', email: user.email ?? '', photoUrl: urlAvatar(profil?.photo_path) }}
    >
      {children}
    </AppShell>
  );
}
