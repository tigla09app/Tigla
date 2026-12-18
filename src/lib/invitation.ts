/** Adresse du site toujours complète (avec https://) et sans « / » final. */
export function urlBase(brute?: string | null): string {
  let u = (brute ?? '').trim().replace(/\/+$/, '');
  if (!u) return 'https://tigla.vercel.app';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u;
}

/** Message d'invitation : le lien est seul sur sa ligne pour être reconnu et cliquable dans WhatsApp, SMS et email. */
export function messageInvitation(responsable: string, atelier: string, lien: string): string {
  return `Bonjour,\n\n${responsable || 'Le responsable'} vous invite à rejoindre l’atelier « ${atelier} » sur Tiigla.\n\nPour accepter l’invitation, ouvrez ce lien :\n${lien}\n\n(Invitation valable 7 jours. Utilisez l’adresse email à laquelle elle a été envoyée.)`;
}
