import Link from 'next/link';
import { ArrowRight, CalendarClock } from 'lucide-react';

export type SectionLegale = { id: string; titre: string; contenu: React.ReactNode };

export function LienContact() {
  return <Link href="/contact">contact@tiigla.com</Link>;
}

/** Mise en page des documents juridiques : bandeau, sommaire fixe, sections numérotées. */
export function PageLegale({ titre, intro, misAJour, sections }: { titre: string; intro: string; misAJour: string; sections: SectionLegale[] }) {
  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="pagne absolute inset-y-0 right-0 w-4 sm:w-8" aria-hidden />
        <div className="pointer-events-none absolute -top-24 left-1/3 h-64 w-[30rem] rounded-full bg-gold-bright/20 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 py-14 sm:py-20">
          <span className="badge bg-white/10 text-gold-bright"><CalendarClock size={14} />Dernière mise à jour : {misAJour}</span>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">{titre}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">{intro}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <nav aria-label="Sommaire" className="sticky top-8">
            <p className="mb-3 text-sm font-semibold text-muted">Sommaire</p>
            <ol className="space-y-1 border-l border-line">
              {sections.map((s, i) => <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-muted transition hover:border-gold-bright hover:text-ink">{i + 1}. {s.titre}</a></li>)}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="legal scroll-mt-8">
              <h2 className="flex items-baseline gap-3 text-2xl font-bold"><span className="font-display text-gold">{i + 1}.</span>{s.titre}</h2>
              <div className="mt-2 text-[15.5px] text-muted">{s.contenu}</div>
            </section>
          ))}

          <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div><p className="font-display text-xl font-bold">Une question sur ce document ?</p><p className="mt-1 text-muted">Écrivez-nous, nous vous répondrons.</p></div>
            <Link href="/contact" className="btn btn-primary">Nous contacter<ArrowRight size={17} /></Link>
          </div>
        </article>
      </div>
    </>
  );
}
