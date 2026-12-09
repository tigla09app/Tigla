export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const utc = (iso: string) => new Date(iso + 'T00:00:00Z');
export const versIso = (d: Date) => d.toISOString().slice(0, 10);
export const ajouterJours = (iso: string, n: number) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return versIso(d); };
/** 0 = lundi … 6 = dimanche */
export const jourSemaine = (iso: string) => (utc(iso).getUTCDay() + 6) % 7;
export const moisSuivant = (m: string, n: number) => { const d = utc(m + '-01'); d.setUTCMonth(d.getUTCMonth() + n); return versIso(d).slice(0, 7); };
export const titreMois = (m: string) => `${MOIS[parseInt(m.slice(5, 7), 10) - 1]} ${m.slice(0, 4)}`;
export const jourLong = (iso: string) => utc(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const jourCourt = (iso: string) => utc(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
