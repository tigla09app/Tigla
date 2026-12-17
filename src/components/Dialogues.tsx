'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Info, XCircle } from 'lucide-react';

type Ton = 'normal' | 'danger';
type OptionsConfirmation = { titre: string; message?: string; confirmer?: string; annuler?: string; ton?: Ton };
type OptionsInfo = { titre: string; message?: string; bouton?: string };
type Toast = { id: number; type: 'succes' | 'erreur' | 'info'; message: string };

type Contexte = {
  confirmer: (o: OptionsConfirmation) => Promise<boolean>;
  informer: (o: OptionsInfo) => Promise<void>;
  toast: (type: Toast['type'], message: string) => void;
};
const Ctx = createContext<Contexte>({ confirmer: async () => false, informer: async () => {}, toast: () => {} });

/** Fenêtres de l'application : confirmations, informations et messages courts (à la place de celles du navigateur). */
export const useDialogues = () => useContext(Ctx);

type Demande = { genre: 'confirmer'; o: OptionsConfirmation; fin: (v: boolean) => void } | { genre: 'info'; o: OptionsInfo; fin: () => void };

export function Dialogues({ children }: { children: React.ReactNode }) {
  const [file, setFile] = useState<Demande[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const principal = useRef<HTMLButtonElement>(null);
  const courante = file[0];

  const confirmer = useCallback((o: OptionsConfirmation) => new Promise<boolean>((fin) => setFile((f) => [...f, { genre: 'confirmer', o, fin }])), []);
  const informer = useCallback((o: OptionsInfo) => new Promise<void>((fin) => setFile((f) => [...f, { genre: 'info', o, fin }])), []);
  const toast = useCallback((type: Toast['type'], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const fermer = useCallback((valeur: boolean) => {
    setFile((f) => {
      const d = f[0];
      if (d) { if (d.genre === 'confirmer') d.fin(valeur); else d.fin(); }
      return f.slice(1);
    });
  }, []);

  useEffect(() => {
    if (!courante) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    principal.current?.focus();
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer(false); };
    window.addEventListener('keydown', touche);
    return () => { document.body.style.overflow = avant; window.removeEventListener('keydown', touche); };
  }, [courante, fermer]);

  const danger = courante?.genre === 'confirmer' && courante.o.ton === 'danger';
  const Icone = courante?.genre === 'info' ? Info : danger ? AlertTriangle : HelpCircle;

  return (
    <Ctx.Provider value={{ confirmer, informer, toast }}>
      {children}

      {courante && (
        <div data-dialogue="1" className="fixed inset-0 z-[90] flex items-end justify-center bg-night/60 p-3 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) fermer(false); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-titre" aria-describedby="dlg-message" className="pb-safe w-full max-w-md animate-rise rounded-3xl border border-line bg-surface p-6 shadow-soft">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${danger ? 'bg-danger/15 text-danger' : 'bg-gold-bright/20 text-gold'}`}><Icone size={24} /></span>
            <h2 id="dlg-titre" className="mt-4 text-xl font-bold">{courante.o.titre}</h2>
            {courante.o.message && <p id="dlg-message" className="mt-2 text-[15px] leading-relaxed text-muted">{courante.o.message}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              {courante.genre === 'confirmer' ? (
                <>
                  <button type="button" onClick={() => fermer(false)} className="btn btn-secondary">{courante.o.annuler ?? 'Annuler'}</button>
                  <button ref={principal} type="button" onClick={() => fermer(true)} className={`btn ${danger ? 'bg-danger text-white hover:brightness-110' : 'btn-primary'}`}>{courante.o.confirmer ?? 'Confirmer'}</button>
                </>
              ) : (
                <button ref={principal} type="button" onClick={() => fermer(true)} className="btn btn-primary">{courante.o.bouton ?? 'Compris'}</button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[95] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="pointer-events-auto flex max-w-md animate-rise items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm shadow-soft">
            {t.type === 'succes' ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" /> : t.type === 'erreur' ? <XCircle size={20} className="mt-0.5 shrink-0 text-danger" /> : <Info size={20} className="mt-0.5 shrink-0 text-gold" />}
            <span className="font-medium">{t.message}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
