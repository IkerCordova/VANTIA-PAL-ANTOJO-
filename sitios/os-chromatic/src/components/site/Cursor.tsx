'use client';

import { useEffect, useRef } from 'react';

/**
 * Cursor propio (solo con mouse o trackpad): un punto que sigue al puntero y un aro que
 * crece sobre enlaces. Sobre las obras (data-cursor="ver") muestra "Ver".
 * El cursor del sistema se conserva: este es un acompañante, no un reemplazo.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced || !dot.current || !ring.current) return;
    const d = dot.current;
    const r = ring.current;
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0;
    let scale = 1, target = 1;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const el = (e.target as HTMLElement | null)?.closest('a, button, [data-cursor], label, select, input, textarea') as HTMLElement | null;
      const view = el?.closest('[data-cursor="ver"]');
      target = view ? 3.2 : el ? 1.8 : 1;
      if (label.current) label.current.style.opacity = view ? '1' : '0';
      d.style.opacity = '1';
      r.style.opacity = '1';
    };
    const leave = () => {
      d.style.opacity = '0';
      r.style.opacity = '0';
    };
    const loop = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      scale += (target - scale) * 0.14;
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${scale})`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[95] hidden mix-blend-difference [@media(pointer:fine)]:block">
      <div ref={dot} className="absolute -top-[3px] -left-[3px] h-1.5 w-1.5 rounded-full bg-bone opacity-0 transition-opacity" />
      <div ref={ring} className="absolute -top-5 -left-5 flex h-10 w-10 items-center justify-center rounded-full border border-bone/70 opacity-0 transition-opacity">
        <span ref={label} className="label text-[4px] tracking-[0.2em] text-bone opacity-0 transition-opacity">
          Ver
        </span>
      </div>
    </div>
  );
}
