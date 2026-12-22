"use client";

import { useEffect } from "react";

export default function ErrorPanel({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="hoja-lg border border-gris-300 px-6 py-16 text-center">
      <h1 className="text-[26px]">No pudimos cargar esta página</h1>
      <p className="mx-auto mt-3 max-w-[46ch] text-gris-600">Supabase no respondió. Tus solicitudes están a salvo; intenta de nuevo en un momento.</p>
      <button type="button" className="boton boton-negro mt-7" onClick={() => retry()}>Intentar de nuevo</button>
    </div>
  );
}
