"use client";

import { useEffect, useRef } from "react";
import { m } from "framer-motion";
import { Check, MessageCircle } from "lucide-react";
import { FINAL, MARCA } from "@/contenido/marca";
import { enlaceWhatsApp } from "@/lib/telefono";
import { primerNombre } from "@/lib/texto";
import { LogoAnimado } from "@/componentes/marca/Logo";
import type { Enviada } from "@/componentes/formulario/Formulario";

export function Confirmacion({ enviada, alTerminar }: { enviada: Enviada; alTerminar: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus({ preventScroll: true }), []);
  const aparece = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.75, delay, ease: [0.2, 0.75, 0.15, 1] as const } });

  return (
    <main className="flex min-h-dvh flex-col bg-negro px-5 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))] text-blanco sm:px-8 lg:px-14 lg:py-12">
      <div className="my-auto grid gap-12 py-8 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-[8vw]">
        {/* El logo se vuelve a armar: el proyecto ya está en marcha. */}
        <LogoAnimado id="final" retraso={0.45} className="w-[clamp(170px,48vw,240px)] lg:w-[clamp(300px,32vw,520px)]" />
        <div className="max-w-[640px]">
          <m.p {...aparece(1.35)} className="flex items-center gap-3 text-[16px]">
            <span className="hoja-sm grid size-7 place-items-center bg-blanco text-negro"><Check size={17} strokeWidth={2.5} aria-hidden /></span>
            Solicitud enviada
          </m.p>
          <m.h1 {...aparece(1.45)} ref={titulo} tabIndex={-1} className="mt-6 text-[clamp(2.4rem,10.5vw,4.6rem)] font-semibold leading-none tracking-[-0.045em] outline-none">{FINAL.titulo}</m.h1>
          <m.div {...aparece(1.6)} className="mt-7 text-[17px] leading-[1.6] text-gris-200">
            <p>Gracias, {primerNombre(enviada.nombre)}. {FINAL.texto}</p>
          </m.div>
          <m.dl {...aparece(1.75)} className="mt-9 flex flex-wrap gap-x-12 gap-y-5 border-t border-blanco/25 pt-6">
            {enviada.tiempoRespuesta && (
              <div><dt className="text-[15px] text-gris-400">Te contactamos en</dt><dd className="mt-0.5 font-titulo text-[19px] font-medium tracking-[-0.02em]">{enviada.tiempoRespuesta}</dd></div>
            )}
            <div><dt className="text-[15px] text-gris-400">Tu folio</dt><dd className="cifras mt-0.5 font-titulo text-[19px] font-medium tracking-[-0.02em]">{enviada.folio}</dd></div>
          </m.dl>
          <m.div {...aparece(1.9)} className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a className="boton boton-blanco" target="_blank" rel="noopener" href={enlaceWhatsApp(MARCA.whatsapp, `Hola, soy ${enviada.nombre}. Acabo de enviar mi solicitud ${enviada.folio}.`)}>
              <MessageCircle size={18} strokeWidth={1.75} aria-hidden /> Escribir a VANTIA
            </a>
            <button type="button" className="enlace min-h-11 text-[15px]" onClick={alTerminar}>Volver al inicio</button>
          </m.div>
        </div>
      </div>
    </main>
  );
}
