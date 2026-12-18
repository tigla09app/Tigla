import type { Metadata } from 'next';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { getContexte } from '@/lib/session';
import { AideForm } from '@/components/AideForm';
import { lienWhatsApp } from '@/lib/whatsapp';
import { LiensLegaux } from '@/components/PublicShell';

export const metadata: Metadata = { title: 'Aide et assistance' };

export default async function Page() {
  const { supabase, user } = await getContexte();
  const [{ data: params }, { data: demandes }] = await Promise.all([
    supabase.from('parametres_plateforme').select('cle, valeur'),
    supabase.from('assistance').select('id, sujet, message, statut, reponse, cree_le, repondu_le').eq('user_id', user.id).order('cree_le', { ascending: false }).limit(20),
  ]);
  const c: Record<string, string> = Object.fromEntries((params ?? []).map((r: any) => [r.cle, r.valeur ?? '']));
  const liste: any[] = demandes ?? [];

  return (
    <>
      <div className="mb-8"><h1 className="text-3xl font-bold md:text-4xl">Aide et assistance</h1><p className="mt-2 max-w-2xl text-muted">Une question, un problème, une idée pour améliorer Tiigla ? Écrivez-nous : votre retour nous aide beaucoup.</p></div>

      {(c.contact_telephone || c.contact_whatsapp || c.contact_email) && (
        <section className="card mb-6 flex flex-wrap items-center gap-3 p-5">
          <div className="mr-auto"><p className="font-display text-lg font-bold">{c.contact_nom || 'Service client'}</p><p className="text-sm text-muted">Pour une urgence, contactez-nous directement.</p></div>
          {c.contact_telephone && <a href={`tel:${c.contact_telephone.replace(/\s/g, '')}`} className="btn btn-secondary"><Phone size={17} />Appeler</a>}
          {c.contact_whatsapp && <a href={lienWhatsApp(c.contact_whatsapp, 'Bonjour, j’ai une question sur Tiigla.')} target="_blank" rel="noopener noreferrer" className="btn bg-[#1faa59] text-white hover:brightness-110"><MessageCircle size={17} />WhatsApp</a>}
          {c.contact_email && <a href={`mailto:${c.contact_email}`} className="btn btn-secondary"><Mail size={17} />Écrire</a>}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6"><h2 className="mb-5 text-xl font-bold">Envoyer une demande</h2><AideForm /></section>
        <section className="card p-6">
          <h2 className="text-xl font-bold">Mes demandes</h2>
          {liste.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">Vous n’avez pas encore envoyé de demande. Les réponses apparaîtront ici.</p> : (
            <ul className="mt-4 space-y-4">
              {liste.map((d) => (
                <li key={d.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{d.sujet}</span><span className={`badge ${d.statut === 'resolue' ? 'bg-success/15 text-success' : d.statut === 'en_cours' ? 'bg-gold-bright/20 text-gold' : 'bg-warn/15 text-warn'}`}>{d.statut === 'resolue' ? 'Résolue' : d.statut === 'en_cours' ? 'En cours' : 'En attente'}</span></div>
                  <p className="mt-1 text-xs text-muted">{new Date(d.cree_le).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</p>
                  <p className="mt-2 whitespace-pre-line text-sm text-muted">{d.message}</p>
                  {d.reponse && <div className="mt-3 rounded-xl bg-indigo-soft p-3.5 text-sm text-indigo"><p className="font-semibold">Réponse de l’assistance</p><p className="mt-1 whitespace-pre-line">{d.reponse}</p></div>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <LiensLegaux className="mt-8 text-muted" />
    </>
  );
}
