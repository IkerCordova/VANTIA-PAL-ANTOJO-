'use client';

import { useEffect } from 'react';

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="wrap grid min-h-[70svh] place-items-center py-32">
      <div className="max-w-xl">
        <p className="label mb-6 text-ash">Algo salió mal</p>
        <h1 className="display text-[clamp(2.6rem,7vw,5.5rem)] leading-[0.95]">
          No pudimos <span className="display-italic">cargar esto</span>
        </h1>
        <p className="mt-6 text-bone-2">Intenta de nuevo. Si persiste, escríbenos por WhatsApp o Instagram desde la página de contacto.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-solid">Reintentar</button>
          <a href="/contacto" className="btn btn-line">Contacto</a>
        </div>
      </div>
    </section>
  );
}
