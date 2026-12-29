import type { Metadata, Viewport } from 'next';
import { Gate } from '@/components/shell/gate';
import { Toasts } from '@/components/shell/toasts';
import './globals.css';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const metadata: Metadata = {
  title: 'VANTIA Sales Command Center',
  description: 'Centro de operaciones comerciales de VANTIA',
  robots: { index: false, follow: false },
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icono.svg`, apple: `${base}/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: 'VANTIA', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0a0a0a' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body>
        <Gate>{children}</Gate>
        <Toasts />
      </body>
    </html>
  );
}
