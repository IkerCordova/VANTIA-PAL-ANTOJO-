"use client";

import { useEffect } from "react";

export default function ErrorSitio({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center bg-negro px-5 py-7 text-blanco sm:px-8 lg:p-14">
      <h1 className="max-w-[14ch] text-[clamp(2.4rem,9vw,4.6rem)] leading-none">Algo no cargó bien.</h1>
      <p className="mt-6 max-w-[44ch] text-gris-200">Tus respuestas siguen guardadas en este dispositivo. Vuelve a cargar la página para continuar.</p>
      <button type="button" className="boton boton-blanco mt-9" onClick={() => window.location.reload()}>Volver a cargar</button>
    </main>
  );
}
