import type { Metadata } from 'next';
import Link from 'next/link';
import { UserPlus } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { annulerInvitation, modifierMembre } from '@/app/actions/equipe';
import { baseSite } from '@/lib/site';
import { messageInvitation } from '@/lib/invitation';
import { ActionForm } from '@/components/ActionForm';
import { CasesPermissions, InviterForm, PartageLien } from '@/components/EquipeUi';
import { SubmitButton } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { ROLES_EQUIPE, LIBELLES_PERMISSIONS } from '@/lib/permissions';
import { dateLongue } from '@/lib/commandes';

export const metadata: Metadata = { title: 'Équipe' };

export default async function Page() {
  const { supabase, membre, permissions, droits, user, profil } = await getContexte();
  if (!membre) return null;
  const [{ data, error }, inv] = await Promise.all([
    supabase.rpc('liste_equipe'),
    permissions.equipe ? supabase.from('invitations').select('id, email, role, jeton, expire_le').eq('statut', 'en_attente').gt('expire_le', new Date().toISOString()).order('cree_le', { ascending: false }) : Promise.resolve({ data: [] as any[] }),
  ]);
  const equipe: any[] = (data as any[]) ?? [], invitations: any[] = (inv as any).data ?? [];
  const max = droits.formule?.max_utilisateurs ?? null;
  const actifs = equipe.filter((m) => m.actif).length;
  const limiteAtteinte = droits.disponible && max !== null && actifs >= max;
  const base = baseSite();

  return (
    <>
      <div className="mb-8"><h1 className="text-3xl font-bold md:text-4xl">Équipe</h1><p className="mt-2 max-w-2xl text-muted">Les personnes qui travaillent dans votre atelier, leur rôle et ce qu’elles peuvent faire.</p></div>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Impossible de charger l’équipe. Vérifiez que la migration 014 a été exécutée sur Supabase.</p>}

      <ul className="card divide-y divide-line overflow-hidden">
        {equipe.map((m) => (
          <li key={m.membre_id} className={`p-5 ${m.actif ? '' : 'bg-surface2/50'}`}>
            <div className="flex flex-wrap items-center gap-3">
              <Avatar nom={m.nom || m.email || '?'} size={44} />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{m.nom || 'Sans nom'}{m.user_id === user.id ? ' (vous)' : ''}</p>{m.email && <p className="truncate text-sm text-muted">{m.email}</p>}</div>
              <span className={`badge ${m.role === 'proprietaire' ? 'bg-gold-bright/20 text-gold' : m.role === 'gestionnaire' ? 'bg-indigo-soft text-indigo' : 'bg-surface2 text-muted'}`}>{ROLES_EQUIPE[m.role]}</span>
              {!m.actif && <span className="badge bg-danger/15 text-danger">Accès suspendu</span>}
            </div>
            {m.role === 'collaborateur' && (
              permissions.equipe ? (
                <ActionForm action={modifierMembre} className="mt-4 space-y-4 border-t border-line pt-4">
                  <input type="hidden" name="id" value={m.membre_id} /><input type="hidden" name="actif" value={m.actif ? '1' : '0'} />
                  <div className="max-w-xs"><label className="label" htmlFor={`r-${m.membre_id}`}>Rôle</label><select id={`r-${m.membre_id}`} name="role" defaultValue={m.role} className="input"><option value="collaborateur">Collaborateur</option><option value="gestionnaire">Gestionnaire (tous les droits de travail)</option></select></div>
                  <CasesPermissions valeurs={m.permissions ?? {}} />
                  <div className="flex flex-wrap gap-2"><SubmitButton className="btn btn-night">Enregistrer les droits</SubmitButton></div>
                </ActionForm>
              ) : <p className="mt-3 text-sm text-muted">Peut : {LIBELLES_PERMISSIONS.filter(([k]) => m.permissions?.[k]).map(([, t]) => t.toLowerCase()).join(', ') || 'consulter les dossiers'}.</p>
            )}
            {m.role === 'gestionnaire' && permissions.equipe && (
              <ActionForm action={modifierMembre} className="mt-4 border-t border-line pt-4">
                <input type="hidden" name="id" value={m.membre_id} /><input type="hidden" name="actif" value={m.actif ? '1' : '0'} /><input type="hidden" name="role" value="gestionnaire" />
                <p className="mb-3 text-sm text-muted">Les gestionnaires ont tous les droits de travail : clients, commandes, avancement et paiements.</p>
                <SubmitButton className="btn btn-secondary py-2">Enregistrer</SubmitButton>
              </ActionForm>
            )}
            {m.role !== 'proprietaire' && permissions.equipe && (
              <ActionForm action={modifierMembre} className="mt-3" confirmation={m.actif ? { titre: 'Suspendre l’accès ?', message: `${m.nom || 'Cette personne'} ne pourra plus se connecter à l’atelier. Son travail déjà enregistré est conservé et vous pourrez lui rendre l’accès.`, confirmer: 'Suspendre l’accès' } : { titre: 'Rendre l’accès ?', message: 'Cette personne retrouvera l’accès à l’atelier avec ses droits actuels.', confirmer: 'Rendre l’accès', ton: 'normal' }}>
                <input type="hidden" name="id" value={m.membre_id} /><input type="hidden" name="actif" value={m.actif ? '0' : '1'} /><input type="hidden" name="role" value={m.role} />
                {LIBELLES_PERMISSIONS.map(([k]) => m.permissions?.[k] ? <input key={k} type="hidden" name={k} value="on" /> : null)}
                <SubmitButton className={`btn btn-ghost py-2 ${m.actif ? 'text-danger' : ''}`}>{m.actif ? 'Suspendre l’accès' : 'Rendre l’accès'}</SubmitButton>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>

      {permissions.equipe && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold"><UserPlus size={20} className="text-gold" />Inviter une personne</h2>
            {limiteAtteinte && <p className="mt-3 rounded-xl bg-warn/10 p-3.5 text-sm text-warn">Votre formule permet {max} utilisateur{(max ?? 0) > 1 ? 's' : ''} et votre équipe est au complet. <Link href="/abonnement" className="font-semibold underline">Voir les formules</Link></p>}
            <div className="mt-5"><InviterForm bloque={limiteAtteinte} /></div>
          </section>
          <section className="card p-6">
            <h2 className="text-xl font-bold">Invitations en attente</h2>
            {invitations.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Aucune invitation en attente. Les invitations sont valables 7 jours.</p> : (
              <ul className="mt-4 space-y-4">
                {invitations.map((i) => (
                  <li key={i.id} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{i.email}</span><span className="badge bg-surface2 text-muted">{ROLES_EQUIPE[i.role]}</span></div>
                    <p className="mb-3 mt-1 text-xs text-muted">Valable jusqu’au {dateLongue(i.expire_le.slice(0, 10))}</p>
                    <PartageLien lien={`${base}/invitation/${i.jeton}`} email={i.email} message={messageInvitation(profil?.nom_complet || '', membre.atelier.nom, `${base}/invitation/${i.jeton}`)} />
                    <ActionForm action={annulerInvitation} className="mt-3" confirmation={{ titre: 'Annuler cette invitation ?', message: 'Le lien ne fonctionnera plus.', confirmer: 'Annuler l’invitation' }}><input type="hidden" name="id" value={i.id} /><SubmitButton className="btn btn-ghost py-2 text-danger">Annuler l’invitation</SubmitButton></ActionForm>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {!permissions.equipe && <p className="mt-6 rounded-xl bg-surface2 p-4 text-sm text-muted">Seul le responsable de l’atelier peut inviter des personnes et gérer leurs droits.</p>}
    </>
  );
}
