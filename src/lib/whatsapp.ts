/** Numéro au format international sans « + » (8 chiffres = numéro burkinabè, indicatif 226 ajouté). */
export function numeroWhatsApp(tel?: string | null): string | null {
  let d = (tel ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 8) d = '226' + d;
  return d.length >= 10 ? d : null;
}

export function lienWhatsApp(tel: string | null | undefined, message: string): string {
  const n = numeroWhatsApp(tel);
  return `https://wa.me/${n ?? ''}?text=${encodeURIComponent(message.replace(/[\u202f\u00a0]/g, ' '))}`;
}
