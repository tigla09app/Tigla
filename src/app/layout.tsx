import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import './globals.css';
import { InstallPrompt, PwaProvider } from '@/components/Pwa';
import { Dialogues } from '@/components/Dialogues';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const sans = Figtree({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Tiigla · Gestion d’atelier de couture', template: '%s · Tiigla' },
  description: 'Clients, mesures, tissus, commandes, délais et paiements : tout votre atelier de couture au même endroit.',
  applicationName: 'Tiigla',
  appleWebApp: { capable: true, title: 'Tiigla', statusBarStyle: 'black' },
  formatDetection: { telephone: false },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  themeColor: '#121838',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const themeScript = `try{if(localStorage.getItem('tigla-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <PwaProvider>
          <Dialogues>
            {children}
            <InstallPrompt />
          </Dialogues>
        </PwaProvider>
      </body>
    </html>
  );
}
