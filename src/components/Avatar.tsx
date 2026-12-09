export const initialesDe = (nom: string) => nom.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || '?';

/** Photo de profil ou logo ; à défaut, les initiales sur fond doré. */
export function Avatar({ url, nom, size = 40, forme = 'rond', className = '' }: { url?: string | null; nom: string; size?: number; forme?: 'rond' | 'carre'; className?: string }) {
  const r = forme === 'rond' ? 'rounded-full' : 'rounded-xl';
  if (url) {
    return <img src={url} alt="" width={size} height={size} decoding="async" className={`shrink-0 bg-surface2 object-cover ${r} ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <span className={`flex shrink-0 items-center justify-center bg-gradient-to-b from-gold-bright to-gold font-display font-bold text-night ${r} ${className}`} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initialesDe(nom)}
    </span>
  );
}
