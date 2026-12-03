import './globals.css';
import type { Metadata, Viewport } from 'next';
import { DM_Sans, Syne } from 'next/font/google';
import NavProgress from '@/components/NavProgress';
import FeitoHost from '@/components/FeitoHost';
import InstalarApp from '@/components/InstalarApp';
import RegistarSW from '@/components/RegistarSW';
import SyncStatus from '@/components/SyncStatus';
import Splash from '@/components/Splash';

const dm = DM_Sans({ subsets: ['latin'], variable: '--font-dm' });
const syne = Syne({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-syne' });

export const metadata: Metadata = {
  title: 'SGL - Descargas',
  applicationName: 'SGL - Descargas',
  appleWebApp: {
    capable: true,
    title: 'Grupo FEM',
    statusBarStyle: 'default',
  },
  icons: { apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f172a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={`${dm.variable} ${syne.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased" suppressHydrationWarning>
        <Splash />
        <NavProgress />
        {children}
        <FeitoHost />
        <InstalarApp />
        <RegistarSW />
        <SyncStatus />
      </body>
    </html>
  );
}
