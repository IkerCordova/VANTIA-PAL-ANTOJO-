'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/**
 * Carril horizontal que se arrastra con el mouse (con inercia) y se desliza con el dedo.
 * Un arrastre no dispara el clic de las obras; el teclado y la rueda funcionan como siempre.
 */
export function DragScroller({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let down = false;
    let moved = false;
    let x0 = 0;
    let s0 = 0;
    let v = 0;
    let lastX = 0;
    let lastT = 0;
    let raf = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(raf);
      down = true;
      moved = false;
      x0 = lastX = e.clientX;
      s0 = el.scrollLeft;
      lastT = performance.now();
      v = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 6) moved = true;
      if (!moved) return;
      el.scrollLeft = s0 - dx;
      const now = performance.now();
      v = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      el.dataset.dragging = 'true';
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      delete el.dataset.dragging;
      let vel = v * 16;
      const glide = () => {
        if (Math.abs(vel) < 0.3) return;
        el.scrollLeft -= vel;
        vel *= 0.94;
        raf = requestAnimationFrame(glide);
      };
      if (moved) raf = requestAnimationFrame(glide);
    };
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
    };
  }, []);
  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      tabIndex={0}
      data-cursor="Arrastra"
      data-lenis-prevent-wheel
      className={cn('no-scrollbar flex cursor-grab snap-x snap-mandatory scroll-px-[var(--gutter)] gap-4 overflow-x-auto px-[var(--gutter)] select-none data-[dragging=true]:cursor-grabbing data-[dragging=true]:snap-none md:gap-6 [@media(pointer:fine)]:snap-none', className)}
    >
      {children}
    </div>
  );
}
