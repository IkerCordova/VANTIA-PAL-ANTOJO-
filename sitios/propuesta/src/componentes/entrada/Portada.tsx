"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { m, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { Firma, TRAZO_DER, TRAZO_IZQ, VISTA_SIMPLE } from "@/componentes/marca/Logo";
import { MARCA, PORTADA } from "@/contenido/marca";

const suave = [0.2, 0.75, 0.15, 1] as const;

export function Portada({
  visible,
  hayBorrador,
  alComenzar,
  alReiniciar,
}: {
  /** La introducción ya terminó: puede entrar el contenido. */
  visible: boolean;
  hayBorrador: boolean;
  alComenzar: () => void;
  alReiniciar: () => void;
}) {
  const reducido = useReducedMotion();
  const estado = visible ? "ver" : "esperar";
  const aparece = (retraso: number) => ({
    animate: estado,
    initial: false as const,
    variants: {
      esperar: { opacity: 0, y: 18, transition: { duration: 0 } },
      ver: { opacity: 1, y: 0, transition: { duration: 0.7, delay: retraso, ease: suave } },
    },
  });

  // La V acompaña al cursor con un desplazamiento mínimo.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 60, damping: 18 });
  const y = useSpring(py, { stiffness: 60, damping: 18 });
  const seccion = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reducido || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const mover = (e: PointerEvent) => {
      px.set((e.clientX / innerWidth - 0.5) * -26);
      py.set((e.clientY / innerHeight - 0.5) * -18);
    };
    addEventListener("pointermove", mover, { passive: true });
    return () => removeEventListener("pointermove", mover);
  }, [px, py, reducido]);

  return (
    <main ref={seccion} className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-blanco">
      {/* El logotipo, a escala de arquitectura. El título se invierte al cruzarlo. */}
      <m.div
        aria-hidden
        style={{ x, y }}
        className="absolute left-[45%] top-[max(20px,env(safe-area-inset-top))] w-[100vw] max-w-none lg:left-[47%] lg:top-[9vh] lg:w-[min(74vw,132vh)]"
      >
        <svg viewBox={VISTA_SIMPLE} className="w-full overflow-visible" fill="#000">
          <defs>
            <clipPath id="portada-izq"><rect x="-2" y="0" width="214" height="196" /></clipPath>
            <clipPath id="portada-der"><rect x="150" y="-1" width="164" height="90.9" /></clipPath>
          </defs>
          <g clipPath="url(#portada-izq)">
            <m.path
              d={TRAZO_IZQ}
              initial={false}
              animate={estado}
              variants={{ esperar: { x: -101, y: -197, transition: { duration: 0 } }, ver: { x: 0, y: 0, transition: { duration: 1.1, ease: [0.76, 0, 0.18, 1] } } }}
            />
          </g>
          <g clipPath="url(#portada-der)">
            <m.path
              d={TRAZO_DER}
              initial={false}
              animate={estado}
              variants={{ esperar: { x: -47, y: 91, transition: { duration: 0 } }, ver: { x: 0, y: 0, transition: { duration: 0.8, delay: 0.75, ease: suave } } }}
            />
          </g>
        </svg>
      </m.div>

      <div className="relative z-10 flex flex-1 flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))] text-blanco mix-blend-difference sm:px-8 lg:px-14 lg:pb-10 lg:pt-9">
        <m.header {...aparece(0.15)}>
          <Firma />
        </m.header>

        <div className="mt-[min(16vw,13vh)] lg:my-auto lg:py-6">
          <h1 className="max-w-[11ch] text-[clamp(2.4rem,min(12vw,13vh),4.6rem)] font-semibold leading-[0.98] tracking-[-0.045em] lg:max-w-[12ch] lg:text-[clamp(4rem,min(7.4vw,12vh),8.2rem)]">
            {PORTADA.titulo.split(" ").map((palabra, i) => (
              // Los márgenes compensan el recorte para que no se coma los descendentes ni la última letra.
              <span key={palabra} className="-mb-[0.16em] -mr-[0.08em] inline-block overflow-hidden pb-[0.16em] pr-[0.08em] align-bottom">
                <m.span
                  className="inline-block"
                  initial={false}
                  animate={estado}
                  variants={{
                    esperar: { y: "108%", transition: { duration: 0 } },
                    ver: { y: "0%", transition: { duration: 0.95, delay: 0.1 + i * 0.09, ease: suave } },
                  }}
                >
                  {palabra}
                </m.span>
                {" "}
              </span>
            ))}
          </h1>
          <m.p {...aparece(0.55)} className="mt-6 max-w-[21.5rem] text-[16.5px] leading-[1.55] sm:max-w-[26rem] lg:mt-8 lg:max-w-[25rem] lg:text-[17px]">
            {PORTADA.subtitulo}
          </m.p>
          <m.div {...aparece(0.7)} className="mt-8 flex flex-col items-start gap-4 lg:mt-10">
            <button type="button" onClick={alComenzar} className="boton boton-blanco min-h-14 px-7 text-[17px]">
              {hayBorrador ? "Continuar mi propuesta" : PORTADA.boton}
              <ArrowRight size={19} strokeWidth={1.75} />
            </button>
            <p className="flex items-center gap-2 text-[15px]">
              <Clock size={16} strokeWidth={1.75} aria-hidden />
              Te tomará {MARCA.tiempoFormulario.replace("-", " a ")}
            </p>
            {hayBorrador && (
              <button type="button" onClick={alReiniciar} className="enlace text-[15px]">
                Empezar de nuevo
              </button>
            )}
          </m.div>
        </div>

        <m.footer {...aparece(0.9)} className="mt-auto flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pt-14 text-[14px] lg:pt-0">
          <p>
            <strong className="block text-[15px] font-medium">{PORTADA.precio}</strong>
            Cada propuesta es personalizada.
          </p>
          <Link href="/privacidad" className="enlace">Aviso de privacidad</Link>
        </m.footer>
      </div>
    </main>
  );
}
