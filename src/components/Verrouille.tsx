import Link from 'next/link';
import { Lock } from 'lucide-react';

/** Affiché quand une fonctionnalité n'est pas incluse dans la formule de l'atelier. */
export function Verrouille({ titre, texte, compact = false, sansBouton = false }: { titre: string; texte?: string; compact?: boolean; sansBouton?: boolean }) {
  return (
    <div className={`card flex flex-col items-center text-center ${compact ? 'px-6 py-10' : 'px-6 py-16'}`}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-bright/20 text-gold"><Lock size={24} /></span>
      <h2 className="mt-5 text-xl font-bold">{titre}</h2>
      <p className="mt-2 max-w-md text-muted">{texte ?? 'Cette fonctionnalité fait partie de la formule Professionnelle et de la formule Atelier. Vos données sont conservées : elles redeviennent accessibles dès que vous changez de formule.'}</p>
      {!sansBouton && <Link href="/abonnement" className="btn btn-primary mt-6">Voir les formules</Link>}
    </div>
  );
}
