import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TIGLA · Gestion d’atelier de couture',
    short_name: 'TIGLA',
    description: 'Clients, mesures, commandes et paiements de votre atelier.',
    start_url: '/tableau-de-bord',
    display: 'standalone',
    background_color: '#F4F3EF',
    theme_color: '#121838',
    lang: 'fr',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
