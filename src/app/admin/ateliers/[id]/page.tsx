import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAdmin, ACTIONS_AUDIT } from '@/lib/admin';
import { estUuid } from '@/lib/clients';
import { dateLongue, fmtFcfa } from '@/lib/commandes';
import { PERIODICITES, STATUTS_ABO } from '@/lib/abonnement';
import { actionAccorder, actionProlonger, actionSuspendre } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Atelier' };
const FORMULES: Record<string, string> = { decouverte: 'Découverte', professionnelle: 'Professionnelle', atelier: 'Atelier' };

export default async function Page({ params }: { params: { id: string } }) {
  if (!estUuid(params.id)) notFound();
  const { supabase, estSuper } = await getAdmin();
  const { data, error } = await supabase.rpc('admin_atelier', { p_id: params.id });
  if (error || !data) notFound();
  const d: any = data, a = d.atelier, o = d.proprietaire, ab = d.abonnement, u = d.usage;
  const suspendu = a.statut === 'suspendu';

  return (
    <>
      <Link href="/admin/ateliers" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Tous les ateliers</Link>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{a.nom}</h1>{suspendu && <span className="badge bg-danger/15 text-danger">Suspendu</span>}</div>
      <p className="mt-1 text-muted">{[a.ville, a.type === 'atelier' ? 'Atelier avec équipe' : 'Couturier indépendant'].filter(Boolean).join(' · ')} · inscrit le {dateLongue(a.cree_le.slice(0, 10))}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Responsable</h2>
          {o ? <dl className="mt-3 space-y-1.5 text-[15px]"><div className="flex justify-between gap-3"><dt className="text-muted">Nom</dt><dd className="font-medium">{o.nom || '—'}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Email</dt><dd className="break-all font-medium">{o.email}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Téléphone</dt><dd className="font-medium">{o.telephone || '—'}</dd></div></dl> : <p className="mt-3 text-sm text-muted">Aucun responsable actif.</p>}
          <h3 className="mb-3 mt-6 font-semibold">Volumes d’utilisation</h3>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line text-center sm:grid-cols-3">
            {[['Clients actifs', u.clients], ['Commandes (total)', u.commandes_total], ['Commandes ce mois', u.commandes_mois], ['Photos', u.photos], ['Utilisateurs', u.membres]].map(([l, v]) => <div key={String(l)} className="bg-surface p-3"><dd className="font-display text-xl font-bold">{Number(v).toLocaleString('fr-FR')}</dd><dt className="text-xs text-muted">{l}</dt></div>)}
          </dl>
        </section>

        <section className="card p-6">
          <h2 className="text-xl font-bold">Abonnement</h2>
          {ab ? <dl className="mt-3 space-y-1.5 text-[15px]">
            <div className="flex justify-between gap-3"><dt className="text-muted">Formule</dt><dd className="font-semibold">{FORMULES[ab.formule]}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Statut</dt><dd className="font-medium">{STATUTS_ABO[ab.statut]}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Périodicité</dt><dd className="font-medium">{ab.periodicite ? PERIODICITES[ab.periodicite] : '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Échéance</dt><dd className="font-medium">{ab.fin ? dateLongue(ab.fin) : 'Sans échéance'}</dd></div>
          </dl> : <p className="mt-3 text-sm text-muted">Aucun abonnement.</p>}

          {estSuper ? (
            <div className="mt-6 space-y-6 border-t border-line pt-6">
              <ActionForm action={actionProlonger} reinitialiser confirmation={{ titre: 'Prolonger l’abonnement ?', message: 'La date d’échéance sera repoussée du nombre de jours indiqué. L’action est enregistrée dans le journal.', confirmer: 'Prolonger', ton: 'normal' }} className="space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <h3 className="font-semibold">Prolonger</h3>
                <div className="grid gap-3 sm:grid-cols-[8rem_1fr]"><input name="jours" type="number" min={1} max={3650} required className="input" placeholder="Jours" aria-label="Nombre de jours" /><input name="motif" className="input" placeholder="Motif (ex. phase de test)" aria-label="Motif" /></div>
                <SubmitButton className="btn btn-secondary">Prolonger</SubmitButton>
              </ActionForm>
              <ActionForm action={actionAccorder} reinitialiser confirmation={{ titre: 'Appliquer cette formule ?', message: 'La formule de l’atelier est remplacée immédiatement. L’action est enregistrée dans le journal.', confirmer: 'Appliquer', ton: 'normal' }} className="space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <h3 className="font-semibold">Accorder une formule</h3>
                <div className="grid gap-3 sm:grid-cols-2"><select name="formule" className="input" aria-label="Formule" defaultValue="professionnelle">{Object.entries(FORMULES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><input name="jours" type="number" min={1} max={3650} className="input" placeholder="Durée en jours" aria-label="Durée en jours" /></div>
                <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="essai" className="h-4 w-4 accent-[#d9a94d]" />La compter comme période d’essai</label>
                <input name="motif" className="input" placeholder="Motif (facultatif)" aria-label="Motif" />
                <SubmitButton className="btn btn-secondary">Appliquer la formule</SubmitButton>
              </ActionForm>
            </div>
          ) : <p className="mt-6 rounded-xl bg-surface2 p-3.5 text-sm text-muted">Le rôle Support ne peut pas modifier les abonnements.</p>}
        </section>
      </div>

      <section className={`card mt-6 p-6 ${suspendu ? 'border-danger/30' : ''}`}>
        <h2 className="text-xl font-bold">{suspendu ? 'Atelier suspendu' : 'Suspension'}</h2>
        {suspendu && <p className="mt-2 text-sm text-muted">Depuis le {dateLongue(String(a.suspendu_le).slice(0, 10))}. Motif : <strong className="text-ink">{a.motif_suspension}</strong>. Les utilisateurs de cet atelier voient un écran de suspension et ne peuvent plus travailler.</p>}
        {estSuper ? (
          <ActionForm action={actionSuspendre} reinitialiser className="mt-4 space-y-3"
            confirmation={suspendu ? { titre: 'Réactiver cet atelier ?', message: 'Ses utilisateurs retrouveront l’accès à leur espace.', confirmer: 'Réactiver', ton: 'normal' } : { titre: 'Suspendre cet atelier ?', message: 'Ses utilisateurs n’auront plus accès à leur espace tant que la suspension dure. Aucune donnée n’est supprimée.', confirmer: 'Suspendre' }}>
            <input type="hidden" name="id" value={a.id} /><input type="hidden" name="suspendre" value={suspendu ? '0' : '1'} />
            {!suspendu && <input name="motif" required minLength={3} className="input" placeholder="Motif de la suspension (obligatoire)" aria-label="Motif de la suspension" />}
            <SubmitButton className={suspendu ? 'btn btn-primary' : 'btn bg-danger text-white hover:brightness-110'}>{suspendu ? 'Réactiver l’atelier' : 'Suspendre l’atelier'}</SubmitButton>
          </ActionForm>
        ) : <p className="mt-3 text-sm text-muted">Le rôle Support ne peut pas suspendre un atelier.</p>}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-bold">Règlements d’abonnement</h2>
          {(d.paiements_abonnement as any[]).length === 0 ? <p className="mt-3 text-sm text-muted">Aucune demande.</p> : <ul className="mt-3 divide-y divide-line">{(d.paiements_abonnement as any[]).map((p) => <li key={p.id} className="flex items-center gap-3 py-3 text-sm"><span className="min-w-0 flex-1"><span className="block font-medium">{FORMULES[p.formule]} · {PERIODICITES[p.periodicite]}</span><span className="text-muted">{dateLongue(p.cree_le.slice(0, 10))}</span></span><span className="font-semibold">{p.montant > 0 ? fmtFcfa(p.montant) : '—'}</span><span className={`badge ${p.statut === 'confirme' ? 'bg-success/15 text-success' : p.statut === 'en_attente' ? 'bg-warn/15 text-warn' : 'bg-surface2 text-muted'}`}>{p.statut === 'confirme' ? 'Payé' : p.statut === 'en_attente' ? 'En attente' : p.statut}</span></li>)}</ul>}
        </section>
        <section className="card p-6">
          <h2 className="text-xl font-bold">Historique des actions</h2>
          {(d.journal as any[]).length === 0 ? <p className="mt-3 text-sm text-muted">Aucune action d’administration sur cet atelier.</p> : <ul className="mt-3 space-y-3">{(d.journal as any[]).map((j, i) => <li key={i} className="border-l-2 border-line pl-3 text-sm"><p className="font-medium">{ACTIONS_AUDIT[j.action] ?? j.action}{j.detail?.motif ? ` · ${j.detail.motif}` : ''}</p><p className="text-xs text-muted">{new Date(j.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {j.acteur_email}</p></li>)}</ul>}
        </section>
      </div>
    </>
  );
}
