import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { SITE_URL } from '@/lib/env';
import { DEFAULT_OG } from '@/lib/seo';

const bodoni = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--font-bodoni', display: 'swap' });
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Os Chromatic · Custom Tattoos en Tepic y Guadalajara', template: '%s · Os Chromatic' },
  description:
    'Os Chromatic, estudio de tatuaje de Oscar Bautista G. en Tepic, Nayarit, y Guadalajara, Jalisco. Neotradicional, full color, new school y blackwork. Cotiza tu idea y reserva tu sesión.',
  applicationName: 'Os Chromatic',
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: 'Os Chromatic',
    url: '/',
    title: 'Os Chromatic · Custom Tattoos en Tepic y Guadalajara',
    description: 'Estudio de tatuaje de Oscar Bautista G. Neotradicional, full color, new school y blackwork. Cotiza tu idea y reserva tu sesión.',
    images: [DEFAULT_OG],
  },
  twitter: { card: 'summary_large_image', images: [DEFAULT_OG.url] },
};

export const viewport: Viewport = {
  themeColor: '#080808',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/**
 * Marca el documento antes de pintar:
 *  · js / reduce-motion: con JS y movimiento permitido, los revelados empiezan ocultos;
 *  · intro: primera visita de la sesión, la entrada cubre la página desde el primer cuadro.
 */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduce-motion');try{if(!/^\\/admin/.test(location.pathname)&&sessionStorage.getItem('oc-intro-v2')!=='1')d.classList.add('intro')}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${bodoni.variable} ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
