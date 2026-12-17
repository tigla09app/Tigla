import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo, LogoMark } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { STATUTS_COMMANDE } from '@/lib/statuts';

export const metadata: Metadata = { title: 'Design system', robots: { index: false } };

const couleurs = [
  ['Canevas', 'bg-canvas', 'Fond des pages'], ['Surface', 'bg-surface', 'Cartes et champs'], ['Indigo nuit', 'bg-night', 'Barre latérale, pieds de page'],
  ['Indigo', 'bg-indigo', 'Liens et repères'], ['Fil d’or', 'bg-gold-bright', 'Action principale'], ['Or profond', 'bg-gold', 'Texte accentué'],
  ['Succès', 'bg-success', 'Prête, payé'], ['Alerte', 'bg-warn', 'Retouche, attention'], ['Garance', 'bg-danger', 'Retard, urgence'],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl space-y-14 px-5 py-10">
      <header className="flex items-center justify-between">
        <Link href="/"><Logo size={38} /></Link>
        <ThemeToggle className="border border-line" />
      </header>
      <div>
        <h1 className="text-4xl font-bold">Design system Tiigla</h1>
        <p className="mt-2 max-w-2xl text-muted">Indigo de teinture, fil d’or et rouge garance : une identité tirée des tissus et de la couture. Basculez en thème sombre pour vérifier les deux versions.</p>
      </div>

      <section>
        <h2 className="mb-5 text-2xl font-bold">Logo</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center justify-center p-8"><Logo size={48} tagline /></div>
          <div className="flex items-center justify-center rounded-2xl bg-night p-8 text-white"><Logo size={48} /></div>
          <div className="card flex items-center justify-center gap-5 p-8"><LogoMark size={72} /><LogoMark size={40} /><LogoMark size={24} /></div>
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">Couleurs</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {couleurs.map(([n, c, u]) => (
            <div key={n} className="card overflow-hidden"><div className={`h-16 ${c} border-b border-line`} /><div className="p-3"><p className="font-semibold">{n}</p><p className="text-xs text-muted">{u}</p></div></div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">Typographie</h2>
        <div className="card space-y-4 p-6">
          <p className="font-display text-5xl font-bold">Bricolage Grotesque</p>
          <p className="text-muted">Titres et chiffres clés : une grotesque expressive, lisible de loin sur un téléphone.</p>
          <hr className="border-line" />
          <p className="text-2xl font-semibold">Figtree, pour tout le texte courant</p>
          <p className="max-w-xl">Rondes et ouvertes, les lettres restent nettes en petite taille : noms de clients, références de commande, montants et notes d’atelier.</p>
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">Boutons et champs</h2>
        <div className="card space-y-6 p-6">
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary">Enregistrer la commande</button>
            <button className="btn btn-night">Enregistrer</button>
            <button className="btn btn-secondary">Annuler</button>
            <button className="btn btn-ghost">Voir plus</button>
            <button className="btn btn-primary" disabled>Indisponible</button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="d1">Nom du client</label><input id="d1" className="input" placeholder="Mariam Sawadogo" /></div>
            <div><label className="label" htmlFor="d2">Téléphone</label><input id="d2" className="input" placeholder="+226 70 00 00 00" /></div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold">Statuts de commande</h2>
        <div className="card flex flex-wrap gap-2.5 p-6">
          {STATUTS_COMMANDE.map((s) => <span key={s.cle} className={`badge ${s.classes}`}>{s.label}</span>)}
        </div>
      </section>
    </div>
  );
}
