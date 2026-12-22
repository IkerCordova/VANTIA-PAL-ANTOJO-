"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { LogoAnimado, TRAZO_DER, TRAZO_IZQ } from "@/componentes/marca/Logo";

/** Centro del trazo izquierdo, en coordenadas del logo: hacia ahí vuela la cámara. */
const CENTRO = { x: 104.6, y: 97.6 };
/** Lo que tarda el logo en completarse, contado desde el primer pintado. */
const DURACION_LOGO = 1750;

/**
 * Negro absoluto, el logo se arma y la cámara entra por su trazo blanco, que
 * inunda la pantalla y se vuelve la interfaz. Un toque o una tecla la salta.
 */
export function Intro({ alTerminar }: { alTerminar: () => void }) {
  const logo = useRef<HTMLDivElement>(null);
  const vuelo = useRef<SVGGElement>(null);
  const [volando, setVolando] = useState(false);
  const [fuera, setFuera] = useState(false);
  const reducido = useReducedMotion();
  const terminar = useRef(alTerminar);
  useEffect(() => {
    terminar.current = alTerminar;
  });

  useEffect(() => {
    let detener: (() => void) | undefined;
    let iniciado = false;

    const salir = () => {
      if (iniciado) return;
      iniciado = true;
      const caja = logo.current?.querySelector("svg")?.getBoundingClientRect();
      if (reducido || !caja || !vuelo.current) {
        setFuera(true);
        terminar.current();
        return;
      }
      setVolando(true);
      const { innerWidth: w, innerHeight: h } = window;
      const k0 = caja.width / 345;
      const k1 = ((w / 2 + 0.511 * (h / 2)) / 54.6) * 1.15;
      const x0 = caja.left + CENTRO.x * k0;
      const y0 = caja.top + (CENTRO.y + 1.5) * k0;
      const pintar = (t: number) => {
        const k = k0 * Math.pow(k1 / k0, t); // zoom exponencial: la velocidad se siente constante
        const p = Math.min(1, t * 1.6);
        const x = x0 + (w / 2 - x0) * p;
        const y = y0 + (h / 2 - y0) * p;
        vuelo.current?.setAttribute("transform", `translate(${x} ${y}) scale(${k}) translate(${-CENTRO.x} ${-CENTRO.y})`);
      };
      pintar(0);
      const a = animate(0, 1, {
        duration: 0.85,
        ease: [0.7, 0, 0.3, 1],
        onUpdate: pintar,
        onComplete: () => {
          setFuera(true);
          terminar.current();
        },
      });
      detener = () => a.stop();
    };

    // La animación del logo arranca con el primer pintado, antes que React.
    const espera = Math.max(250, (reducido ? 700 : DURACION_LOGO) - performance.now());
    const reloj = window.setTimeout(salir, Math.min(espera, DURACION_LOGO));
    window.addEventListener("pointerdown", salir, { once: true });
    window.addEventListener("keydown", salir, { once: true });
    return () => {
      window.clearTimeout(reloj);
      window.removeEventListener("pointerdown", salir);
      window.removeEventListener("keydown", salir);
      detener?.();
    };
  }, [reducido]);

  if (fuera) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-negro text-blanco" data-intro>
      <div ref={logo} className={`absolute inset-0 grid place-items-center ${volando ? "invisible" : ""}`}>
        <LogoAnimado id="intro" className="w-[clamp(150px,42vw,230px)]" />
      </div>
      <svg className="absolute inset-0 size-full" aria-hidden visibility={volando ? "visible" : "hidden"}>
        <g ref={vuelo} fill="#fff">
          <path d={TRAZO_IZQ} />
          <path d={TRAZO_DER} />
        </g>
      </svg>
    </div>
  );
}
