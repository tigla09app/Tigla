'use client';
import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { Copy, Mail, MessageCircle, Share2 } from 'lucide-react';
import { accepterInvitation, creerInvitation, type EquipeState } from '@/app/actions/equipe';
import { Field, Notice, SubmitButton } from '@/components/ui';
import { useDialogues } from '@/components/Dialogues';
import { lienWhatsApp } from '@/lib/whatsapp';
import { DEFAUT_COLLABORATEUR, LIBELLES_PERMISSIONS } from '@/lib/permissions';

export function CasesPermissions({ valeurs = DEFAUT_COLLABORATEUR }: { valeurs?: Record<string, boolean> }) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="label">Ce que cette personne peut faire</legend>
      {LIBELLES_PERMISSIONS.map(([cle, titre, aide]) => (
        <label key={cle} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 hover:bg-surface2">
          <input type="checkbox" name={cle} defaultChecked={!!valeurs[cle]} className="mt-1 h-4 w-4 accent-[#d9a94d]" />
          <span><span className="block text-sm font-semibold">{titre}</span><span className="text-xs text-muted">{aide}</span></span>
        </label>
      ))}
      <p className="text-xs text-muted">La consultation des dossiers est toujours possible pour toute l’équipe.</p>
    </fieldset>
  );
}

/** Lien d'invitation cliquable, avec copie, WhatsApp, email et partage du téléphone. */
export function PartageLien({ lien, message, email }: { lien: string; message: string; email?: string }) {
  const { toast } = useDialogues();
  const [partage, setPartage] = useState(false);
  useEffect(() => { setPartage(typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function'); }, []);
  async function copier() { try { await navigator.clipboard.writeText(lien); toast('succes', 'Lien copié.'); } catch { toast('erreur', 'Copie impossible : touchez le lien pour l’ouvrir puis copiez-le.'); } }
  async function partager() { try { await (navigator as any).share({ title: 'Invitation Tiigla', text: message }); } catch {} }
  return (
    <div className="space-y-3">
      <a href={lien} target="_blank" rel="noopener noreferrer" className="block break-all rounded-xl border border-line bg-surface2 p-3 text-sm font-medium text-gold underline underline-offset-4">{lien}</a>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copier} className="btn btn-secondary"><Copy size={16} />Copier le lien</button>
        <a href={lienWhatsApp(null, message)} target="_blank" rel="noopener noreferrer" className="btn bg-[#1faa59] text-white hover:brightness-110"><MessageCircle size={16} />WhatsApp</a>
        <a href={`mailto:${email ?? ''}?subject=${encodeURIComponent('Invitation à rejoindre un atelier sur Tiigla')}&body=${encodeURIComponent(message)}`} className="btn btn-secondary"><Mail size={16} />Email</a>
        {partage && <button type="button" onClick={partager} className="btn btn-secondary"><Share2 size={16} />Partager…</button>}
      </div>
    </div>
  );
}

export function InviterForm({ bloque }: { bloque: boolean }) {
  const [state, action] = useFormState<EquipeState, FormData>(creerInvitation, null);
  const [role, setRole] = useState('collaborateur');
  return (
    <form action={action} className="space-y-5">
      {state?.error && <Notice state={{ error: state.error }} />}
      {state?.success && <Notice state={{ success: state.success }} />}
      <Field label="Adresse email de la personne" name="email" type="email" required placeholder="prenom@exemple.com" hint="Elle devra créer son compte (ou se connecter) avec exactement cette adresse." disabled={bloque} />
      <div>
        <label className="label" htmlFor="role">Rôle</label>
        <select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="input" disabled={bloque}>
          <option value="collaborateur">Collaborateur : droits choisis ci-dessous</option>
          <option value="gestionnaire">Gestionnaire : tous les droits de travail</option>
        </select>
      </div>
      {role === 'collaborateur' && <CasesPermissions />}
      <SubmitButton className="btn btn-primary">Créer l’invitation</SubmitButton>
      {state?.lien && <div className="rounded-xl border border-success/30 bg-success/5 p-4"><p className="mb-3 text-sm font-semibold">Lien à envoyer :</p><PartageLien lien={state.lien} email={state.email} message={state.message ?? state.lien} /></div>}
    </form>
  );
}

export function AccepterForm({ jeton }: { jeton: string }) {
  const [state, action] = useFormState<EquipeState, FormData>(accepterInvitation, null);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice state={{ error: state.error }} />}
      <input type="hidden" name="jeton" value={jeton} />
      <SubmitButton>Accepter l’invitation</SubmitButton>
    </form>
  );
}
