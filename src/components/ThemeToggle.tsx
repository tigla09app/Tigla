'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);

  function basculer() {
    const suivant = !dark;
    setDark(suivant);
    document.documentElement.classList.toggle('dark', suivant);
    try { localStorage.setItem('tigla-theme', suivant ? 'dark' : 'light'); } catch {}
  }

  return (
    <button type="button" onClick={basculer} className={`btn-icon ${className}`}
      aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
