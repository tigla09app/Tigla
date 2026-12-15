'use client';
import { useState } from 'react';
import { Download, Loader2, MessageCircle, Printer } from 'lucide-react';
import type { DocPdf } from '@/lib/pdf';
import { lienWhatsApp } from '@/lib/whatsapp';
import { useDialogues } from '@/components/Dialogues';

/** Télécharger un vrai PDF, le partager (WhatsApp…) ou l'imprimer. */
export function DocumentActions({ doc, telephone, message }: { doc: DocPdf; telephone?: string | null; message: string }) {
  const { informer, toast } = useDialogues();
  const [occupe, setOccupe] = useState<null | 'pdf' | 'wa'>(null);

  async function fabriquer() {
    const { genererPdf } = await import('@/lib/pdf');
    const blob = await genererPdf(doc);
    return new File([blob], `${doc.fichier}.pdf`, { type: 'application/pdf' });
  }
  function enregistrer(f: File) {
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function telecharger() {
    setOccupe('pdf');
    try { enregistrer(await fabriquer()); toast('succes', 'PDF enregistré dans les téléchargements de votre appareil.'); }
    catch { toast('erreur', 'Le PDF n’a pas pu être créé. Réessayez.'); }
    finally { setOccupe(null); }
  }

  async function partager() {
    setOccupe('wa');
    try {
      const f = await fabriquer();
      const nav: any = navigator;
      if (nav.canShare && nav.canShare({ files: [f] })) {
        try { await nav.share({ files: [f], title: doc.titreDoc, text: message }); }
        catch (e: any) { if (e?.name !== 'AbortError') throw e; }
        return;
      }
      // Ordinateur ou navigateur sans partage de fichier : on enregistre le PDF puis on ouvre WhatsApp avec le message
      enregistrer(f);
      setOccupe(null);
      await informer({ titre: 'PDF prêt à envoyer', message: `Le fichier « ${f.name} » vient d’être enregistré sur votre appareil. WhatsApp va s’ouvrir avec le message prêt : joignez le PDF avec le trombone (ou le +), puis envoyez.`, bouton: 'Ouvrir WhatsApp' });
      window.open(lienWhatsApp(telephone, message), '_blank', 'noopener');
    } catch { toast('erreur', 'Le partage n’a pas pu être préparé. Réessayez.'); }
    finally { setOccupe(null); }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={telecharger} disabled={!!occupe} className="btn btn-primary">{occupe === 'pdf' ? <Loader2 className="animate-spin" size={17} /> : <Download size={17} />}Télécharger le PDF</button>
      <button type="button" onClick={partager} disabled={!!occupe} className="btn bg-[#1faa59] text-white hover:brightness-110">{occupe === 'wa' ? <Loader2 className="animate-spin" size={17} /> : <MessageCircle size={17} />}Partager sur WhatsApp</button>
      <button type="button" onClick={() => window.print()} className="btn btn-ghost hidden sm:inline-flex"><Printer size={17} />Imprimer</button>
    </div>
  );
}
