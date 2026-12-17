'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Download, Share, SquarePlus, X, Zap, Smartphone, WifiOff } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { NAV } from '@/lib/nav';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

type PwaCtx = {
  pret: boolean;            // détection terminée
  installee: boolean;       // application déjà installée (ou ouverte en mode application)
  peutInstaller: boolean;   // le navigateur propose l'installation en un clic
  ios: boolean;             // iPhone/iPad : installation manuelle via « Partager »
  installer: () => Promise<boolean>;
};

const Ctx = createContext<PwaCtx>({ pret: false, installee: false, peutInstaller: false, ios: false, installer: async () => false });
export const usePwa = () => useContext(Ctx);

const CLE_INSTALLEE = 'tigla-installee';
const CLE_REPORT = 'tigla-install-report';
const DELAI_RAPPEL_MS = 7 * 24 * 3600 * 1000;

function lire(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
function ecrire(k: string, v: string | null) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }

function enModeApplication() {
  const mq = (q: string) => window.matchMedia(q).matches;
  return mq('(display-mode: standalone)') || mq('(display-mode: fullscreen)') || mq('(display-mode: minimal-ui)') || mq('(display-mode: window-controls-overlay)') || (navigator as any).standalone === true;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [pret, setPret] = useState(false);
  const [installee, setInstallee] = useState(false);
  const [ios, setIos] = useState(false);
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const evtRef = useRef<BIPEvent | null>(null);

  useEffect(() => {
    // 1. Service worker (rend l'application installable et gère le mode hors connexion)
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

    // 2. L'application est-elle déjà installée ?
    const standalone = enModeApplication();
    document.documentElement.classList.toggle('is-standalone', standalone);
    let deja = standalone || lire(CLE_INSTALLEE) === '1';
    if (standalone) ecrire(CLE_INSTALLEE, '1');

    const ua = navigator.userAgent;
    const appleMobile = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIos(appleMobile && !standalone);
    setInstallee(deja);
    setPret(true);

    // Chrome/Edge (Android, Windows) : détecte une installation faite depuis le navigateur
    const nav: any = navigator;
    if (!deja && typeof nav.getInstalledRelatedApps === 'function') {
      nav.getInstalledRelatedApps().then((apps: unknown[]) => {
        if (apps && apps.length > 0) { ecrire(CLE_INSTALLEE, '1'); setInstallee(true); }
      }).catch(() => {});
    }

    // 3. Le navigateur propose l'installation : preuve que l'application n'est PAS installée
    const surPropose = (e: Event) => {
      e.preventDefault();
      evtRef.current = e as BIPEvent;
      setEvt(e as BIPEvent);
      ecrire(CLE_INSTALLEE, null);
      setInstallee(false);
    };
    const surInstallee = () => { ecrire(CLE_INSTALLEE, '1'); evtRef.current = null; setEvt(null); setInstallee(true); };
    const mq = window.matchMedia('(display-mode: standalone)');
    const surMode = () => { if (mq.matches) { ecrire(CLE_INSTALLEE, '1'); setInstallee(true); document.documentElement.classList.add('is-standalone'); } };

    window.addEventListener('beforeinstallprompt', surPropose);
    window.addEventListener('appinstalled', surInstallee);
    mq.addEventListener?.('change', surMode);
    return () => {
      window.removeEventListener('beforeinstallprompt', surPropose);
      window.removeEventListener('appinstalled', surInstallee);
      mq.removeEventListener?.('change', surMode);
    };
  }, []);

  const installer = useCallback(async () => {
    const e = evtRef.current;
    if (!e) return false;
    await e.prompt();
    const { outcome } = await e.userChoice;
    evtRef.current = null; setEvt(null);
    if (outcome === 'accepted') { ecrire(CLE_INSTALLEE, '1'); setInstallee(true); return true; }
    return false;
  }, []);

  return <Ctx.Provider value={{ pret, installee, peutInstaller: !!evt && !installee, ios, installer }}>{children}</Ctx.Provider>;
}

/** Fenêtre d'invitation à installer l'application (jamais affichée si elle est déjà installée). */
export function InstallPrompt() {
  const { pret, installee, peutInstaller, ios, installer } = usePwa();
  const [visible, setVisible] = useState(false);
  const [guideIos, setGuideIos] = useState(false);
  const chemin = usePathname();
  const dansApp = [...NAV.map((n) => n.href), '/parametres'].some((h) => chemin === h || chemin.startsWith(h + '/'));
  const possible = pret && !installee && (peutInstaller || ios);

  useEffect(() => {
    if (!possible) { setVisible(false); return; }
    const report = Number(lire(CLE_REPORT) ?? 0);
    if (report && Date.now() - report < DELAI_RAPPEL_MS) return; // refusée récemment
    const t = setTimeout(() => setVisible(true), 2500);
    return () => clearTimeout(t);
  }, [possible]);

  useEffect(() => {
    if (!visible) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') plusTard(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [visible]);

  function plusTard() { ecrire(CLE_REPORT, String(Date.now())); setVisible(false); setGuideIos(false); }
  async function accepter() {
    if (peutInstaller) { const ok = await installer(); if (!ok) ecrire(CLE_REPORT, String(Date.now())); setVisible(false); }
    else setGuideIos(true);
  }

  if (!visible || !possible) return null;
  return (
    <div className={`pb-safe pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-3 sm:inset-x-auto sm:right-6 sm:px-0 ${dansApp ? 'bottom-20 md:bottom-6' : 'bottom-3 sm:bottom-6'}`}>
      <div role="dialog" aria-labelledby="pwa-titre" className="pointer-events-auto w-full max-w-md animate-rise overflow-hidden rounded-3xl border border-line bg-surface shadow-soft sm:w-[24rem]">
        <div className="relative p-5">
          <button onClick={plusTard} aria-label="Fermer" className="btn-icon absolute right-2 top-2 h-9 w-9"><X size={18} /></button>
          <div className="flex items-center gap-4 pr-8">
            <LogoMark size={52} />
            <div>
              <h2 id="pwa-titre" className="text-lg font-bold leading-tight">Installer Tiigla</h2>
              <p className="text-sm text-muted">Gratuit, sans passer par une boutique.</p>
            </div>
          </div>

          {!guideIos ? (
            <>
              <ul className="mt-4 space-y-2 text-sm">
                {[[Zap, 'Un accès direct depuis votre écran d’accueil'], [Smartphone, 'Une vraie application plein écran'], [WifiOff, 'Rappels et alertes sur votre appareil']].map(([I, t]: any) => (
                  <li key={t} className="flex items-center gap-2.5"><I size={16} className="shrink-0 text-gold" />{t}</li>
                ))}
              </ul>
              <div className="mt-5 flex gap-2.5">
                <button onClick={plusTard} className="btn btn-secondary flex-1">Plus tard</button>
                <button onClick={accepter} className="btn btn-primary flex-[1.4]"><Download size={17} />{peutInstaller ? 'Installer' : 'Comment faire ?'}</button>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <p className="text-sm font-semibold">Sur iPhone et iPad, en 3 gestes :</p>
              <ol className="mt-3 space-y-3 text-sm">
                <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface2"><Share size={16} /></span>Touchez le bouton <strong>Partager</strong> de Safari</li>
                <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface2"><SquarePlus size={16} /></span>Choisissez <strong>Sur l’écran d’accueil</strong></li>
                <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface2"><Check size={16} /></span>Touchez <strong>Ajouter</strong></li>
              </ol>
              <button onClick={plusTard} className="btn btn-night mt-5 w-full">J’ai compris</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Bloc des paramètres : permet d'installer l'application à tout moment. */
export function InstallCard() {
  const { pret, installee, peutInstaller, ios, installer } = usePwa();
  const [guide, setGuide] = useState(false);
  if (!pret) return <p className="text-sm text-muted">Vérification…</p>;
  if (installee) return <p className="flex items-center gap-2 text-sm font-medium text-success"><Check size={17} />Tiigla est installée sur cet appareil.</p>;
  if (peutInstaller) return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">Ajoutez Tiigla à votre écran d’accueil pour l’ouvrir comme une vraie application.</p>
      <button onClick={() => installer()} className="btn btn-primary"><Download size={17} />Installer</button>
    </div>
  );
  if (ios) return (
    <div>
      <p className="text-sm text-muted">Sur iPhone et iPad : touchez <strong>Partager</strong>, puis <strong>Sur l’écran d’accueil</strong>, puis <strong>Ajouter</strong>.</p>
    </div>
  );
  return <p className="text-sm text-muted">Pour installer Tiigla, utilisez le menu de votre navigateur (« Installer l’application » ou « Ajouter à l’écran d’accueil »). L’option apparaît dans Chrome, Edge et Safari.</p>;
}
