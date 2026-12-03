import type { Metadata } from 'next';
import { Wallet } from 'lucide-react';
import { ComingSoon } from '@/components/ComingSoon';

export const metadata: Metadata = { title: 'Paiements' };

export default function Page() {
  return <ComingSoon titre="Paiements" sous="Avances, versements et soldes, sans rien oublier d’encaisser." version="V5" Icon={Wallet}
    points={['Avance et paiements complémentaires par commande', 'Solde restant calculé automatiquement', 'Espèces, Mobile Money, virement ou autre mode de paiement', 'Reçus à imprimer ou à enregistrer en PDF']} />;
}
