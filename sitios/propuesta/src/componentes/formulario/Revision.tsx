"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { AnimatePresence, m } from "framer-motion";
import { ETAPAS } from "@/contenido/etapas";
import type { Respuestas } from "@/lib/esquema";
import { construirResumen } from "@/lib/resumen";
import { useNavegacion } from "./navegacion";

/** Todas las respuestas en un solo lugar, para revisarlas o corregirlas antes de enviar. */
export function Revision() {
  const { control } = useFormContext<Respuestas>();
  const respuestas = useWatch({ control }) as Respuestas;
  const [abierta, setAbierta] = useState(false);
  const { irAEtapa } = useNavegacion();
  // Los datos de contacto ya están a la vista en este mismo paso.
  const secciones = abierta ? construirResumen(respuestas).filter((s) => s.titulo !== ETAPAS[4].titulo) : [];

  return (
    <div className="hoja border border-gris-300">
      <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)} className="flex min-h-14 w-full items-center justify-between gap-4 px-5 text-left font-medium">
        {abierta ? "Ocultar mis respuestas" : "Revisar mis respuestas"}
        <svg viewBox="0 0 12 8" className={`w-3 flex-none transition-transform duration-300 ${abierta ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M1 1.5 6 6.5 11 1.5" /></svg>
      </button>
      <AnimatePresence initial={false}>
        {abierta && (
          <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.75, 0.15, 1] }} className="overflow-hidden">
            <div className="grid gap-8 px-5 pb-6 pt-2">
              {secciones.map((s) => {
                // Los bloques por giro no tienen etapa propia: se editan en el paso de detalles.
                const propia = ETAPAS.findIndex((e) => e.titulo === s.titulo);
                return (
                  <section key={s.titulo}>
                    <div className="flex items-baseline justify-between gap-4 border-b border-gris-200 pb-2">
                      <h2 className="text-[17px]">{s.titulo}</h2>
                      <button type="button" className="enlace flex-none text-[15px]" onClick={() => irAEtapa(propia, propia >= 0 ? undefined : "detalles")}>Editar<span className="sr-only"> {s.titulo}</span></button>
                    </div>
                    <dl className="mt-3 grid gap-3">
                      {s.renglones.map((r) => (
                        <div key={r.pregunta} className="grid gap-0.5 sm:grid-cols-[2fr_3fr] sm:gap-6">
                          <dt className="text-[15px] text-gris-500">{r.pregunta}</dt>
                          <dd className="whitespace-pre-line break-words text-[15px]">{r.respuesta.join(", ")}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
