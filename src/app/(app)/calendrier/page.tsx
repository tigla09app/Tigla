import type { Metadata } from 'next';
import { CalendarDays } from 'lucide-react';
import { ComingSoon } from '@/components/ComingSoon';

export const metadata: Metadata = { title: 'Calendrier' };

export default function Page() {
  return <ComingSoon titre="Calendrier" sous="Vos essayages et livraisons, et l’alerte avant de promettre une date de trop." version="V6" Icon={CalendarDays}
    points={['Livraisons, essayages et retards sur un seul calendrier', 'Alerte quand une journée est déjà trop chargée', 'Dates alternatives proposées avant de confirmer un délai']} />;
}
