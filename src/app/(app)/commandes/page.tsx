import type { Metadata } from 'next';
import { Scissors } from 'lucide-react';
import { ComingSoon } from '@/components/ComingSoon';

export const metadata: Metadata = { title: 'Commandes' };

export default function Page() {
  return <ComingSoon titre="Commandes" sous="De la prise de mesures à la livraison, chaque vêtement suivi." version="V4" Icon={Scissors}
    points={['Une référence unique par commande, plusieurs vêtements possibles', 'Photos du tissu et du modèle rattachées à la bonne commande', 'Statuts de « Nouvelle commande » à « Livrée »', 'Commandes urgentes ou en retard mises en évidence']} />;
}
