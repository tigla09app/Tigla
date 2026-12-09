/** Affiché instantanément pendant le chargement d'une rubrique : l'application répond tout de suite au toucher. */
export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Chargement">
      <div className="h-9 w-56 rounded-xl bg-surface2" />
      <div className="mt-3 h-4 w-80 max-w-full rounded-lg bg-surface2" />
      <div className="mt-8 h-40 rounded-2xl bg-surface2" />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="h-56 rounded-2xl bg-surface2" />
        <div className="h-56 rounded-2xl bg-surface2" />
      </div>
    </div>
  );
}
