import type { Metadata, Viewport } from 'next';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/geist-mono';
import './globals.css';
import { RESTAURANTE } from '@/content/restaurante';
import { esquemaRestaurante } from '@/lib/esquema';
import { ruta } from '@/lib/ruta';

const titulo = `${RESTAURANTE.nombre} · Mariscos, aguachiles y botanas de camarón`;
const descripcion =
  'Aguachiles, ceviches, botanas de camarón y especialidades del mar; cortes, pizzas, hamburguesas, alitas y combos. Explora la carta 2026 de CHON y reserva tu mesa.';

// Origen público para Open Graph: el dominio del restaurante o, mientras no exista, el de publicación.
const origen = RESTAURANTE.url ?? (process.env.NEXT_PUBLIC_SITIO_URL || 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(origen),
  title: titulo,
  description: descripcion,
  applicationName: RESTAURANTE.nombre,
  keywords: ['CHON', 'mariscos', 'aguachile', 'ceviche', 'botana de camarón', 'tostadas', 'alitas', 'boneless', 'pizza', 'restaurante'],
  icons: {
    icon: [{ url: ruta('/icono.svg'), type: 'image/svg+xml' }, { url: ruta('/icono-32.png'), sizes: '32x32', type: 'image/png' }],
    apple: ruta('/apple-touch-icon.png'),
  },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: RESTAURANTE.nombre,
    title: titulo,
    description: descripcion,
    images: [{ url: ruta('/og.jpg'), width: 1200, height: 630, alt: `${RESTAURANTE.nombre}: mar con fuego` }],
  },
  twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: [ruta('/og.jpg')] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#0b0a08',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <head>
        <script
          type="application/ld+json"
          // Datos estructurados: solo información confirmada (carta y precios).
          dangerouslySetInnerHTML={{ __html: JSON.stringify(esquemaRestaurante()) }}
        />
      </head>
      <body className="grano">{children}</body>
    </html>
  );
}
