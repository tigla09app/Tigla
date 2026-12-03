export function Credit({ className = '' }: { className?: string }) {
  return (
    <span className={className}>
      Réalisé par{' '}
      <a href="https://www.digiapro.com" target="_blank" rel="noopener noreferrer" className="font-semibold underline decoration-gold-bright/60 underline-offset-4 hover:text-gold-bright">Digiapro</a>
    </span>
  );
}
