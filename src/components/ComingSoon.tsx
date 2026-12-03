import { Check, type LucideIcon } from 'lucide-react';

export function PageHeader({ titre, sous }: { titre: string; sous?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-bold md:text-4xl">{titre}</h1>
      {sous && <p className="mt-2 max-w-2xl text-muted">{sous}</p>}
    </div>
  );
}

export function ComingSoon({ titre, sous, version, Icon, points }: { titre: string; sous: string; version: string; Icon: LucideIcon; points: string[] }) {
  return (
    <>
      <PageHeader titre={titre} sous={sous} />
      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-[1fr_16rem]">
          <div className="p-6 md:p-10">
            <span className="badge bg-gold-bright/20 text-gold">Disponible en {version}</span>
            <h2 className="mt-4 text-2xl font-bold">Cet espace est en préparation</h2>
            <p className="mt-2 max-w-lg text-muted">La base de votre atelier est prête. Ce module arrive à la prochaine étape de la construction. Voici ce que vous pourrez y faire :</p>
            <ul className="mt-6 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"><Check size={13} strokeWidth={3} /></span>{p}
                </li>
              ))}
            </ul>
          </div>
          <div className="pagne relative hidden items-center justify-center md:flex" aria-hidden>
            <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-night/85 text-gold-bright backdrop-blur"><Icon size={40} strokeWidth={1.6} /></span>
          </div>
        </div>
      </div>
    </>
  );
}
