'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { demanderFormule } from '@/app/actions/abonnement';
import { useDialogues } from '@/components/Dialogues';

type Props = { code: string; nom: string; periodicite: string; courante: boolean; enAttente: boolean; autorise: boolean; recommande?: boolean };

export function ChoixFormule({ code, nom, periodicite, courante, enAttente, autorise, recommande }: Props) {
  const { confirmer, informer, toast } = useDialogues();
  const router = useRouter();
  const [occupe, setOccupe] = useState(false);

  async function choisir() {
    const gratuite = code === 'decouverte';
    const ok = await confirmer({
      titre: gratuite ? 'Passer à la formule Découverte ?' : `Choisir la formule ${nom} ?`,
      message: gratuite
        ? 'Vos données sont conservées, mais les limites de la formule Découverte s’appliquent, et le calendrier, les paiements et les notifications ne seront plus disponibles.'
        : 'Votre demande est enregistrée avec la périodicité choisie. Aucun paiement n’est demandé pour le moment : les abonnements ouvriront après la phase de test, et vous gardez votre formule actuelle en attendant.',
      confirmer: gratuite ? 'Passer à Découverte' : 'Enregistrer ma demande', ton: gratuite ? 'danger' : 'normal',
    });
    if (!ok) return;
    setOccupe(true);
    const r = await demanderFormule(code, periodicite);
    setOccupe(false);
    if (r.error) { toast('erreur', r.error); return; }
    if (r.resultat === 'demande') await informer({ titre: 'Demande enregistrée', message: `Votre demande pour la formule ${nom} est bien enregistrée. Aucun règlement n’est demandé pour le moment : vous serez prévenu dès l’ouverture des abonnements.`, bouton: 'Compris' });
    else toast('succes', 'Formule Découverte appliquée.');
    router.refresh();
  }

  if (courante) return <span className="btn btn-secondary pointer-events-none w-full opacity-70">Formule actuelle</span>;
  if (!autorise) return <span className="block text-center text-xs text-muted">Réservé au responsable et aux gestionnaires</span>;
  return (
    <button type="button" onClick={choisir} disabled={occupe} className={`btn w-full ${recommande ? 'btn-primary' : 'btn-secondary'}`}>
      {occupe && <Loader2 className="animate-spin" size={16} />}{enAttente ? 'Redemander cette formule' : code === 'decouverte' ? 'Passer à Découverte' : 'Choisir cette formule'}
    </button>
  );
}
