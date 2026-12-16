import type { Metadata } from 'next';
import Link from 'next/link';
import { getAdmin } from '@/lib/admin';
import { dateLongue, fmtFcfa } from '@/lib/commandes';
import { PERIODICITES } from '@/lib/abonnement';
import { actionConfirmerPaiement, actionRefuserPaiement } from '@/app/actions/admin';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/ui';

export const metadata: Metadata = { title: 'Abonnements' };
const FORMULES: Record<string, string> = { decouverte: 'Découverte', professionnelle: 'Professionnelle', atelier: 'Atelier' };

export default async function Page({ searchParams }: { searchParams: { vue?: string } }) {
  const { supabase, estSuper } = await getAdmin();
  const historique = searchParams.vue === 'historique';
  const { data, error } = await supabase.rpc('admin_demandes_abonnement', { p_statut: historique ? null : 'en_attente' });
  const lignes = ((data as any[]) ?? []).filter((d) => (historique ? d.statut !== 'en_attente' : true));

  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">Abonnements</h1>
      <p className="mb-6 mt-2 max-w-2xl text-muted">Les demandes de formule payante arrivent ici. Après réception du règlement, confirmez-le : la formule est activée immédiatement. Quand le paiement en ligne sera branché, ces confirmations deviendront automatiques.</p>
      <div className="mb-5 flex gap-2">
        <Link href="/admin/abonnements" className={`rounded-full border px-4 py-2 text-sm font-semibold ${!historique ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted'}`}>En attente</Link>
        <Link href="/admin/abonnements?vue=historique" className={`rounded-full border px-4 py-2 text-sm font-semibold ${historique ? 'border-night bg-night text-white' : 'border-line bg-surface text-muted'}`}>Historique</Link>
      </div>
      {error && <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error.message}</p>}
      {lignes.length === 0 && !error ? <div className="card px-6 py-14 text-center text-muted">{historique ? 'Aucun règlement traité pour le moment.' : 'Aucune demande en attente.'}</div> : (
        <ul className="space-y-4">
          {lignes.map((d) => (
            <li key={d.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Link href={`/admin/ateliers/${d.atelier_id}`} className="font-display text-lg font-bold hover:underline">{d.atelier_nom}</Link>
                <span className="badge bg-gold-bright/20 text-gold">{FORMULES[d.formule]} · {PERIODICITES[d.periodicite]}</span>
                <span className="font-semibold">{d.montant > 0 ? fmtFcfa(d.montant) : 'Tarif non défini'}</span>
                <span className={`badge ml-auto ${d.statut === 'confirme' ? 'bg-success/15 text-success' : d.statut === 'en_attente' ? 'bg-warn/15 text-warn' : 'bg-surface2 text-muted'}`}>{d.statut === 'confirme' ? 'Payé' : d.statut === 'en_attente' ? 'En attente' : d.statut === 'echoue' ? 'Refusé' : 'Annulé'}</span>
              </div>
              <p className="mt-1 text-sm text-muted">Demandée le {dateLongue(d.cree_le.slice(0, 10))}{d.statut === 'confirme' && d.periode_debut ? ` · valable du ${dateLongue(d.periode_debut)} au ${dateLongue(d.periode_fin)}${d.mode ? ` · ${d.mode}` : ''}${d.reference ? ` · réf. ${d.reference}` : ''}` : ''}</p>
              {d.statut === 'en_attente' && estSuper && (
                <div className="mt-4 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
                  <ActionForm action={actionConfirmerPaiement} className="space-y-3" confirmation={{ titre: 'Confirmer ce paiement ?', message: 'La formule sera activée tout de suite pour cet atelier. Vérifiez que le règlement a bien été reçu.', confirmer: 'Confirmer et activer', ton: 'normal' }}>
                    <input type="hidden" name="id" value={d.id} />
                    <div className="grid gap-3 sm:grid-cols-2"><select name="mode" className="input" aria-label="Mode de paiement" defaultValue="mobile_money"><option value="mobile_money">Mobile Money</option><option value="especes">Espèces</option><option value="virement">Virement</option><option value="autre">Autre</option></select><input name="reference" className="input" placeholder="Référence (facultatif)" aria-label="Référence" /></div>
                    <SubmitButton className="btn btn-primary">Paiement reçu : activer la formule</SubmitButton>
                  </ActionForm>
                  <ActionForm action={actionRefuserPaiement} className="space-y-3" confirmation={{ titre: 'Refuser cette demande ?', message: 'L’atelier garde sa formule actuelle.', confirmer: 'Refuser' }}>
                    <input type="hidden" name="id" value={d.id} />
                    <input name="motif" className="input" placeholder="Motif du refus (facultatif)" aria-label="Motif" />
                    <SubmitButton className="btn btn-secondary text-danger">Refuser la demande</SubmitButton>
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
