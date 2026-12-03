import type { Metadata } from 'next';
import { Users } from 'lucide-react';
import { ComingSoon } from '@/components/ComingSoon';

export const metadata: Metadata = { title: 'Clients' };

export default function Page() {
  return <ComingSoon titre="Clients" sous="Votre fichier clients, avec les profils de la famille et leurs mesures." version="V2" Icon={Users}
    points={['Créer une fiche client en quelques secondes', 'Associer conjoint, enfants et proches à un client principal', 'Retrouver une fiche par nom ou téléphone, sans doublon', 'Consulter l’historique des commandes et des paiements']} />;
}
