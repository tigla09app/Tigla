'use server';
import { createClient } from '@/lib/supabase/server';
import { EMAIL_CONTACT, SUJETS_CONTACT } from '@/lib/contact';

export type ContactState = { error?: string; envoye?: boolean } | null;
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function envoyerContact(_: ContactState, fd: FormData): Promise<ContactState> {
  // Anti-robots : champ piège invisible + délai minimal de remplissage
  if (txt(fd, 'site') !== '') return { envoye: true };
  const t = Number(txt(fd, 't'));
  if (!t || Date.now() - t < 2500) return { error: 'Veuillez réessayer dans un instant.' };

  const nom = txt(fd, 'nom'), email = txt(fd, 'email').toLowerCase(), sujet = txt(fd, 'sujet'), message = txt(fd, 'message');
  if (nom.length < 2) return { error: 'Indiquez votre nom.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Cette adresse email n’est pas valide.' };
  if (!(sujet in SUJETS_CONTACT)) return { error: 'Choisissez le sujet de votre message.' };
  if (message.length < 10) return { error: 'Votre message est un peu court : décrivez votre demande en quelques phrases.' };
  if (message.length > 3000) return { error: 'Votre message est trop long (3 000 caractères au maximum).' };
  if (fd.get('consentement') !== 'on') return { error: 'Veuillez accepter le traitement de vos données pour répondre à votre message.' };

  // 1. Archivage (aucun message n'est perdu)
  const supabase = createClient();
  const { error } = await supabase.rpc('soumettre_contact', { p_nom: nom, p_email: email, p_sujet: SUJETS_CONTACT[sujet], p_message: message });
  const archive = !error;
  if (error && /réessayez|récemment|sollicité/i.test(error.message)) return { error: error.message };

  // 2. Envoi à l'adresse de contact par Resend
  let envoye = false;
  const cle = process.env.RESEND_API_KEY;
  if (cle) {
    try {
      const rep = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.CONTACT_EMAIL_FROM || 'Tiigla <no-reply@mailer.tiigla.com>',
          to: [process.env.CONTACT_EMAIL_TO || EMAIL_CONTACT],
          reply_to: email,
          subject: `[Contact Tiigla] ${SUJETS_CONTACT[sujet]} · ${nom}`,
          text: `Nouveau message depuis le formulaire de contact\n\nNom : ${nom}\nEmail : ${email}\nSujet : ${SUJETS_CONTACT[sujet]}\n\n${message}`,
          html: `<div style="font-family:Arial,sans-serif;color:#263445;max-width:560px"><h2 style="color:#10243a">Nouveau message de contact</h2><p><strong>Nom :</strong> ${echapper(nom)}<br><strong>Email :</strong> ${echapper(email)}<br><strong>Sujet :</strong> ${echapper(SUJETS_CONTACT[sujet])}</p><div style="background:#f4f7fa;border-left:3px solid #16a085;padding:14px;white-space:pre-wrap">${echapper(message)}</div><p style="font-size:12px;color:#84909c">Répondez directement à cet email : la réponse part vers ${echapper(email)}.</p></div>`,
        }),
      });
      envoye = rep.ok;
    } catch {}
  }
  if (!archive && !envoye) return { error: 'Votre message n’a pas pu être envoyé. Réessayez dans un instant ou écrivez-nous à ' + EMAIL_CONTACT + '.' };
  return { envoye: true };
}
