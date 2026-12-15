import type { Metadata } from 'next';
import { LoginForms } from '@/components/admin/LoginForms';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const { siguiente } = await searchParams;
  return (
    <main className="grid min-h-svh bg-ink text-bone lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-line p-12 lg:flex">
        <p className="font-display text-2xl">
          Os <span className="label ml-1">Chromatic</span>
        </p>
        <p className="display text-[5vw] leading-[0.9]">
          Panel <span className="display-italic">del estudio</span>
        </p>
        <p className="label text-ash">Acceso solo para el equipo</p>
      </div>
      <div className="grid place-items-center px-6 py-20">
        <div className="w-full max-w-sm">
          <h1 className="display mb-10 text-5xl leading-none lg:hidden">Panel</h1>
          <LoginForms next={siguiente ?? ''} />
        </div>
      </div>
    </main>
  );
}
