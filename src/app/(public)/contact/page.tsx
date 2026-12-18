import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { ContactForm } from '@/components/ContactForm';
import { EMAIL_CONTACT } from '@/lib/contact';

export const metadata: Metadata = { title: 'Contact', description: 'Une question, une suggestion ou besoin d’aide ? Écrivez à l’équipe Tiigla.' };

export default async function Page() {
  // Pré-remplit le formulaire pour un utilisateur connecté
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const email = session?.user?.email ?? '';
  let nom = '';
  if (session) { const { data } = await supabase.from('profils').select('nom_complet').eq('id', session.user.id).maybeSingle(); nom = data?.nom_complet ?? ''; }

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:pt-10">
      <div className="grid overflow-hidden rounded-[2rem] border border-line bg-surface shadow-soft lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative overflow-hidden bg-night p-8 text-white sm:p-10">
          <div className="pagne absolute inset-y-0 left-0 w-3 sm:w-4" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-gold-bright/20 blur-3xl" aria-hidden />
          <div className="relative pl-3 sm:pl-4">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Parlons de votre atelier</h1>
            <p className="mt-4 text-white/70">Une question, une suggestion ou un souci ? Écrivez-nous : chaque message est lu par l’équipe Tiigla.</p>
            <ul className="mt-9 space-y-6">
              <li className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-bright"><Mail size={20} /></span><div><p className="font-semibold">Par email</p><a href={`mailto:${EMAIL_CONTACT}`} className="text-white/75 underline-offset-4 hover:underline">{EMAIL_CONTACT}</a></div></li>
              <li className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-bright"><Clock size={20} /></span><div><p className="font-semibold">Réponse</p><p className="text-white/75">Nous répondons par email, dès que possible.</p></div></li>
              <li className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-bright"><ShieldCheck size={20} /></span><div><p className="font-semibold">Vos données</p><p className="text-white/75">Utilisées uniquement pour vous répondre. <Link href="/confidentialite" className="underline underline-offset-4">En savoir plus</Link></p></div></li>
            </ul>
            <div className="mt-10 rounded-2xl bg-white/5 p-5">
              <p className="flex items-center gap-2 font-semibold"><LifeBuoy size={18} className="text-gold-bright" />Déjà utilisateur ?</p>
              <p className="mt-1.5 text-sm text-white/70">Depuis votre espace, la page « Aide et assistance » permet de suivre vos demandes et d’en recevoir les réponses dans l’application.</p>
              <Link href={session ? '/aide' : '/connexion'} className="mt-3 inline-block text-sm font-semibold text-gold-bright underline underline-offset-4">{session ? 'Ouvrir l’aide' : 'Me connecter'}</Link>
            </div>
          </div>
        </aside>
        <section className="p-6 sm:p-10">
          <h2 className="mb-6 text-2xl font-bold">Envoyer un message</h2>
          <ContactForm nomInitial={nom} emailInitial={email} />
        </section>
      </div>
    </div>
  );
}
