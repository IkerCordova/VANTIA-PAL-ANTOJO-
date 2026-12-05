'use client';

import Lenis from 'lenis';
import { MotionConfig } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { POR_ID } from '@/lib/carta';

/**
 * Estado compartido de la experiencia:
 * - platillo abierto (con enlace compartible #platillo/<id>)
 * - datos que la carta pasa a la reservación
 * - desplazamiento suave (Lenis), que se detiene con los diálogos abiertos
 */

interface Ctx {
  platilloId: string | null;
  abrirPlatillo: (id: string) => void;
  cerrarPlatillo: () => void;
  irA: (selector: string, opciones?: { offset?: number }) => void;
  detenerScroll: (detener: boolean) => void;
  prellenado: { sucursalId?: string; nota?: string; marca: number };
  prellenarReserva: (d: { sucursalId?: string; nota?: string }) => void;
  /** true cuando termina el cargador inicial: arranca la entrada de la portada. */
  revelado: boolean;
  revelar: () => void;
}

const Contexto = createContext<Ctx | null>(null);

export function useExperiencia() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useExperiencia fuera de <Experiencia>');
  return c;
}

const PREFIJO = '#platillo/';

export function Experiencia({ children }: { children: ReactNode }) {
  const [platilloId, setPlatilloId] = useState<string | null>(null);
  const [prellenado, setPrellenado] = useState<Ctx['prellenado']>({ marca: 0 });
  const [revelado, setRevelado] = useState(false);
  const revelar = useCallback(() => setRevelado(true), []);
  const lenis = useRef<Lenis | null>(null);

  // Desplazamiento suave, solo si el usuario no pidió reducir movimiento.
  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir) return;
    // Las anclas usan el scroll-padding-top del documento (cabecera + barra de la carta).
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: true, allowNestedScroll: true });
    lenis.current = l;
    let raf = 0;
    const bucle = (t: number) => {
      l.raf(t);
      raf = requestAnimationFrame(bucle);
    };
    raf = requestAnimationFrame(bucle);
    return () => {
      cancelAnimationFrame(raf);
      l.destroy();
      lenis.current = null;
    };
  }, []);

  // Enlace compartible a un platillo
  useEffect(() => {
    const leer = () => {
      const h = decodeURIComponent(window.location.hash);
      if (h.startsWith(PREFIJO)) {
        const id = h.slice(PREFIJO.length);
        if (POR_ID.has(id)) setPlatilloId(id);
      } else {
        setPlatilloId(null);
      }
    };
    leer();
    window.addEventListener('hashchange', leer);
    return () => window.removeEventListener('hashchange', leer);
  }, []);

  const abrirPlatillo = useCallback((id: string) => {
    setPlatilloId(id);
    history.replaceState(null, '', `${location.pathname}${location.search}${PREFIJO}${id}`);
  }, []);

  const cerrarPlatillo = useCallback(() => {
    setPlatilloId(null);
    if (location.hash.startsWith(PREFIJO)) history.replaceState(null, '', `${location.pathname}${location.search}`);
  }, []);

  const irA = useCallback((selector: string, opciones?: { offset?: number }) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return;
    // El desfase de la cabecera lo pone `scroll-padding-top` en globals.css; `offset` solo ajusta extra.
    const offset = opciones?.offset ?? 0;
    if (lenis.current) lenis.current.scrollTo(el, { offset, duration: 1.4 });
    else el.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, []);

  const detenerScroll = useCallback((d: boolean) => {
    if (d) lenis.current?.stop();
    else lenis.current?.start();
  }, []);

  const prellenarReserva = useCallback((d: { sucursalId?: string; nota?: string }) => {
    setPrellenado((p) => ({ ...p, ...d, marca: p.marca + 1 }));
  }, []);

  const valor = useMemo(
    () => ({ platilloId, abrirPlatillo, cerrarPlatillo, irA, detenerScroll, prellenado, prellenarReserva, revelado, revelar }),
    [platilloId, abrirPlatillo, cerrarPlatillo, irA, detenerScroll, prellenado, prellenarReserva, revelado, revelar],
  );

  return (
    <MotionConfig reducedMotion="user">
      <Contexto.Provider value={valor}>{children}</Contexto.Provider>
    </MotionConfig>
  );
}
