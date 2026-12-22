"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { m, useAnimationControls, useReducedMotion } from "framer-motion";

type Letrero = { numero: string; titulo: string } | null;
type Cruzar = (letrero: Letrero, cambiar: () => void) => Promise<void>;

const Contexto = createContext<Cruzar>(async (_, cambiar) => cambiar());
export const useCortina = () => useContext(Contexto);

const CORTE = "52vh"; // inclinación de 27° sobre la altura de la pantalla

/**
 * Transición entre etapas: un corte negro con la inclinación del logo cruza la
 * pantalla, presenta la etapa que sigue y se retira.
 */
export function Cortina({ children }: { children: React.ReactNode }) {
  const panel = useAnimationControls();
  const rotulo = useAnimationControls();
  const [letrero, setLetrero] = useState<Letrero>(null);
  const [activa, setActiva] = useState(false);
  const ocupada = useRef(false);
  const reducido = useReducedMotion();

  const cruzar = useCallback<Cruzar>(
    async (nuevo, cambiar) => {
      if (reducido || ocupada.current) return cambiar();
      ocupada.current = true;
      setLetrero(nuevo);
      setActiva(true);
      // Un cuadro para que el letrero exista antes de animarlo.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      panel.set({ x: "100%" });
      rotulo.set({ x: 90, opacity: 0 });
      void rotulo.start({ x: 0, opacity: 1, transition: { duration: 0.6, delay: 0.12, ease: [0.2, 0.75, 0.15, 1] } });
      await panel.start({ x: "0%", transition: { duration: 0.5, ease: [0.76, 0, 0.18, 1] } });
      cambiar();
      await new Promise((r) => setTimeout(r, nuevo ? 380 : 60));
      void rotulo.start({ x: -70, opacity: 0, transition: { duration: 0.35, ease: [0.6, 0, 0.9, 0.4] } });
      await panel.start({ x: "-100%", transition: { duration: 0.55, ease: [0.76, 0, 0.18, 1] } });
      setActiva(false);
      ocupada.current = false;
    },
    [panel, reducido, rotulo],
  );

  const valor = useMemo(() => cruzar, [cruzar]);
  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" style={{ visibility: activa ? "visible" : "hidden" }} data-cortina={activa || undefined} aria-hidden>
        <m.div
          animate={panel}
          initial={{ x: "100%" }}
          className="absolute inset-y-0 bg-negro"
          style={{
            left: `-${CORTE}`,
            right: `-${CORTE}`,
            clipPath: `polygon(0 0, calc(100% - ${CORTE}) 0, 100% 100%, ${CORTE} 100%)`,
          }}
        />
        <m.div animate={rotulo} initial={{ opacity: 0 }} className="absolute inset-0 flex flex-col justify-center px-6 text-blanco sm:px-12 lg:px-[34%]">
          {letrero && (
            <>
              <span className="font-titulo cifras text-[clamp(7rem,30vw,15rem)] font-semibold leading-[0.8] tracking-[-0.06em]">{letrero.numero}</span>
              <span className="font-titulo mt-7 max-w-[14ch] text-[clamp(1.6rem,6vw,2.6rem)] font-medium leading-[1.08] tracking-[-0.03em]">{letrero.titulo}</span>
            </>
          )}
        </m.div>
      </div>
    </Contexto.Provider>
  );
}
