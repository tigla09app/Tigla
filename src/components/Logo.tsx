'use client';
import { useId } from 'react';

/** Symbole Tiigla : un point de couture (le T) traversé par une aiguille dont le fil se déroule. */
export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label="Tiigla" className={className}>
      <defs>
        <linearGradient id={`${id}b`} x1="8" y1="2" x2="56" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#273170" />
          <stop offset="1" stopColor="#0E1334" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="14" y1="14" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F6DC9B" />
          <stop offset=".5" stopColor="#D9A94D" />
          <stop offset="1" stopColor="#A87424" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="61" height="61" rx="18" fill={`url(#${id}b)`} stroke="#D9A94D" strokeOpacity=".35" />
      <path d="M15 19H49" stroke={`url(#${id}g)`} strokeWidth="3.4" strokeLinecap="round" strokeDasharray="6.5 4.5" />
      <path d="M29.6 26C29.6 23.6 30.6 22.4 32 22.4C33.4 22.4 34.4 23.6 34.4 26L33.1 47L32 54L30.9 47Z" fill={`url(#${id}g)`} />
      <ellipse cx="32" cy="27" rx="1" ry="2.1" fill="#101536" />
      <path d="M32 27C32 37 46 33 46 43.5C46 50 38.5 50.5 36.5 45.5" stroke={`url(#${id}g)`} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Logo complet. La couleur du mot Tiigla suit la couleur du texte du parent. */
export function Logo({ size = 36, tagline = false, className = '' }: { size?: number; tagline?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="font-display font-bold tracking-[0.14em]" style={{ fontSize: size * 0.66 }}>TIIGLA</span>
        {tagline && <span className="mt-1 text-[11px] font-medium text-gold-bright">L’atelier, bien tenu.</span>}
      </span>
    </span>
  );
}
