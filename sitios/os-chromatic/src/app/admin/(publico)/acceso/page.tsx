import type { Metadata } from 'next';
import { SetPassword } from '@/components/admin/SetPassword';

export const metadata: Metadata = { title: 'Definir contraseña' };

/** Destino de invitaciones y recuperación: define la contraseña con la sesión del enlace. */
export default function AccessPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-ink px-6 text-bone">
      <div className="w-full max-w-sm">
        <p className="label mb-6 text-ash">Panel del estudio</p>
        <h1 className="display mb-10 text-5xl leading-none">
          Tu <span className="display-italic">contraseña</span>
        </h1>
        <SetPassword />
      </div>
    </main>
  );
}
