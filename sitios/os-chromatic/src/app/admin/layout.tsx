import type { Metadata } from 'next';
import Link from 'next/link';
import { isSupabaseConfigured } from '@/lib/env';

export const metadata: Metadata = { title: { default: 'Panel', template: '%s · Panel · Os Chromatic' }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <main className="grid min-h-svh place-items-center bg-ink px-6 text-bone">
        <div className="max-w-lg">
          <p className="label mb-6 text-ash">Panel del estudio</p>
          <h1 className="display text-5xl leading-none">
            Panel <span className="display-italic">sin conectar</span>
          </h1>
          <p className="mt-6 leading-relaxed text-bone-2">
            Este sitio está en modo vista previa. Para usar el panel (reservas, cotizaciones, portafolio, tarifas y ajustes) hay que conectar el proyecto de Supabase con las variables de entorno descritas en el README.
          </p>
          <Link href="/" className="btn btn-line mt-10">
            Volver al sitio
          </Link>
        </div>
      </main>
    );
  }
  return children;
}
