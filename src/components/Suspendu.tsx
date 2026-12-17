import { Ban, MessageCircle, Phone } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ConfirmForm } from '@/components/ConfirmForm';
import { signOut } from '@/app/actions/auth';
import { lienWhatsApp } from '@/lib/whatsapp';

export function Suspendu({ motif, contact }: { motif?: string | null; contact: Record<string, string> }) {
  const tel = contact.contact_telephone, wa = contact.contact_whatsapp;
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg text-center">
        <div className="mb-8 flex justify-center"><Logo size={40} /></div>
        <div className="card p-7">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/15 text-danger"><Ban size={24} /></span>
          <h1 className="mt-4 text-2xl font-bold">Votre espace est suspendu</h1>
          <p className="mt-2 text-muted">L’accès à votre atelier est temporairement suspendu. Aucune de vos données n’est supprimée.</p>
          {motif && <p className="mt-4 rounded-xl bg-surface2 p-3 text-left text-sm"><strong>Motif :</strong> {motif}</p>}
          {(tel || wa) && <p className="mt-5 text-sm text-muted">Contactez {contact.contact_nom || 'le service client'} pour en savoir plus :</p>}
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {tel && <a href={`tel:${tel.replace(/\s/g, '')}`} className="btn btn-secondary"><Phone size={17} />{tel}</a>}
            {wa && <a href={lienWhatsApp(wa, 'Bonjour, mon espace Tiigla est suspendu. Pouvez-vous m’aider ?')} target="_blank" rel="noopener noreferrer" className="btn bg-[#1faa59] text-white hover:brightness-110"><MessageCircle size={17} />WhatsApp</a>}
          </div>
          <ConfirmForm action={signOut} titre="Se déconnecter ?" message="Vous devrez saisir à nouveau votre email et votre mot de passe." confirmer="Se déconnecter" ton="normal" className="mt-6"><button className="btn btn-ghost">Se déconnecter</button></ConfirmForm>
        </div>
      </div>
    </div>
  );
}
