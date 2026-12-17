'use client';
import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { BellOff, BellRing, Loader2, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { enregistrerAbonnement, enregistrerPreferences, supprimerAbonnement } from '@/app/actions/notifications';
import { usePwa } from '@/components/Pwa';
import { useDialogues } from '@/components/Dialogues';
import { Notice, SubmitButton } from '@/components/ui';

const CLE_PUBLIQUE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function versUint8(b64: string) {
  const rempli = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const brut = atob(rempli);
  return Uint8Array.from(brut, (c) => c.charCodeAt(0));
}

/** Activation des notifications push sur cet appareil. */
export function PushCard() {
  const { ios, installee } = usePwa();
  const { confirmer, informer, toast } = useDialogues();
  const [pret, setPret] = useState(false);
  const [supporte, setSupporte] = useState(false);
  const [active, setActive] = useState(false);
  const [refusee, setRefusee] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      setSupporte(ok);
      if (ok) {
        setRefusee(Notification.permission === 'denied');
        try {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          setActive(!!sub && Notification.permission === 'granted');
        } catch {}
      }
      setPret(true);
    })();
  }, []);

  async function activer() {
    setErreur(null); setInfo(null); setOccupe(true);
    try {
      if (!CLE_PUBLIQUE) throw new Error('La clé de notification n’est pas encore configurée sur le site.');
      if (Notification.permission === 'denied') {
        await informer({ titre: 'Notifications bloquées', message: 'Votre navigateur bloque les notifications de Tiigla. Touchez le cadenas à gauche de l’adresse du site, choisissez « Paramètres du site », puis passez « Notifications » sur « Autoriser ». Revenez ensuite ici.', bouton: 'J’ai compris' });
        return;
      }
      if (Notification.permission === 'default') {
        const continuer = await confirmer({ titre: 'Recevoir vos rappels de livraison ?', message: 'Tiigla vous préviendra des livraisons à venir, des essayages et des retards, même quand l’application est fermée. Votre navigateur va ensuite vous demander une dernière confirmation : choisissez « Autoriser ».', confirmer: 'Continuer', annuler: 'Plus tard', ton: 'normal' });
        if (!continuer) return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setRefusee(permission === 'denied'); throw new Error('Autorisation non accordée. Vous pouvez la modifier dans les réglages de votre navigateur.'); }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versUint8(CLE_PUBLIQUE) }); }
        catch { sub = null; throw new Error('Ce navigateur n’a pas pu créer l’abonnement aux notifications.'); }
      }
      const j: any = sub.toJSON();
      const r = await enregistrerAbonnement({ endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, ua: navigator.userAgent.slice(0, 200) });
      if (r.error) throw new Error(r.error);
      setActive(true); toast('succes', 'Notifications activées sur cet appareil.');
    } catch (e: any) { setErreur(e?.message ?? 'Activation impossible.'); }
    finally { setOccupe(false); }
  }

  async function desactiver() {
    if (!(await confirmer({ titre: 'Désactiver les notifications ?', message: 'Cet appareil ne recevra plus vos rappels de livraison. Vous pourrez les réactiver à tout moment.', confirmer: 'Désactiver', ton: 'normal' }))) return;
    setErreur(null); setInfo(null); setOccupe(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { const endpoint = sub.endpoint; await sub.unsubscribe(); await supprimerAbonnement(endpoint); }
      setActive(false); toast('info', 'Notifications désactivées sur cet appareil.');
    } catch (e: any) { setErreur(e?.message ?? 'Désactivation impossible.'); }
    finally { setOccupe(false); }
  }

  async function tester() {
    setErreur(null); setInfo(null); setOccupe(true);
    try {
      const { data, error } = await createClient().functions.invoke('envoyer-push-test');
      if (error) throw new Error('La fonction de test n’est pas joignable. Vérifiez son déploiement sur Supabase.');
      if (data?.error) throw new Error(data.error);
      toast(data?.envoyes > 0 ? 'succes' : 'info', data?.envoyes > 0 ? `Notification de test envoyée (${data.envoyes} appareil${data.envoyes > 1 ? 's' : ''}).` : data?.info ?? 'Aucun appareil n’a reçu la notification.');
    } catch (e: any) { setErreur(e?.message ?? 'Test impossible.'); }
    finally { setOccupe(false); }
  }

  if (!pret) return <p className="text-sm text-muted">Vérification…</p>;
  if (ios && !installee) return <p className="rounded-xl bg-surface2 p-3.5 text-sm text-muted">Sur iPhone et iPad, les notifications ne fonctionnent que si Tiigla est <strong>installée sur l’écran d’accueil</strong> (Partager, puis « Sur l’écran d’accueil »). Ouvrez ensuite l’application depuis son icône pour les activer.</p>;
  if (!supporte) return <p className="text-sm text-muted">Ce navigateur ne gère pas les notifications push. Les alertes restent visibles dans l’application, via la cloche.</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {active ? (
          <>
            <button onClick={tester} disabled={occupe} className="btn btn-secondary">{occupe ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}Envoyer un test</button>
            <button onClick={desactiver} disabled={occupe} className="btn btn-ghost"><BellOff size={16} />Désactiver</button>
          </>
        ) : (
          <button onClick={activer} disabled={occupe || refusee} className="btn btn-primary">{occupe ? <Loader2 className="animate-spin" size={16} /> : <BellRing size={16} />}Activer les notifications</button>
        )}
      </div>
      <p className="text-sm text-muted">{active ? 'Cet appareil recevra vos rappels, même quand Tiigla est fermée.' : refusee ? 'Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages de votre navigateur, puis revenez ici.' : 'Chaque appareil (téléphone, ordinateur) s’active séparément.'}</p>
      {info && <p role="status" className="text-sm font-medium text-success">{info}</p>}
      {erreur && <p role="alert" className="text-sm text-danger">{erreur}</p>}
    </div>
  );
}

const RAPPELS: [string, string][] = [
  ['j7', '7 jours avant la livraison'], ['j3', '3 jours avant la livraison'], ['j1', 'La veille de la livraison'], ['j0', 'Le jour de la livraison'],
  ['retard', 'Commandes en retard'], ['essayage', 'Essayages (la veille et le jour même)'], ['solde', 'Soldes à encaisser (rappel hebdomadaire)'],
];

/** Choix des rappels souhaités. */
export function PreferencesForm({ prefs }: { prefs: Record<string, boolean> | null }) {
  const [state, action] = useFormState(enregistrerPreferences, null);
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />
      <ul className="divide-y divide-line">
        {RAPPELS.map(([cle, label]) => (
          <li key={cle}>
            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span className="text-[15px]">{label}</span>
              <span className="relative inline-flex shrink-0">
                <input type="checkbox" name={cle} defaultChecked={prefs ? prefs[cle] !== false : true} className="peer sr-only" />
                <span className="h-7 w-12 rounded-full bg-line transition peer-checked:bg-success peer-focus-visible:ring-4 peer-focus-visible:ring-gold-bright/30" />
                <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
              </span>
            </label>
          </li>
        ))}
      </ul>
      <SubmitButton className="btn btn-night">Enregistrer mes rappels</SubmitButton>
    </form>
  );
}
