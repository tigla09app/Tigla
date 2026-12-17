import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://tigla.vercel.app';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Tiigla · Gestion d’atelier de couture',
    short_name: 'Tiigla',
    description: 'Clients, mesures, commandes et paiements de votre atelier.',
    start_url: '/tableau-de-bord',
    scope: '/',
    display: 'standalone', // plein écran sans barre d'adresse
    background_color: '#F4F3EF',
    theme_color: '#121838',
    lang: 'fr',
    categories: ['business', 'productivity'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Permet au site de reconnaître que l'application est déjà installée
    related_applications: [{ platform: 'webapp', url: `${SITE}/manifest.webmanifest` }],
    prefer_related_applications: false,
  } as MetadataRoute.Manifest;
}
