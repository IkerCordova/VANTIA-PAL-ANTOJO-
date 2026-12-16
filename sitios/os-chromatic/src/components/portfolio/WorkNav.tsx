'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Navegación entre obras con el teclado (← →) y deslizando en táctil sobre la imagen.
 * En el visor superpuesto reemplaza la entrada del historial para que "atrás" lo cierre.
 */
export function WorkNav({ prev, next, replace, zone }: { prev: string; next: string; replace: boolean; zone: string }) {
  const router = useRouter();
  useEffect(() => {
    const go = (href: string) => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false }));
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable=true]')) return;
      if (e.key === 'ArrowLeft') go(prev);
      if (e.key === 'ArrowRight') go(next);
    };
    const area = document.querySelector<HTMLElement>(`[data-swipe="${zone}"]`);
    let x0 = 0;
    let y0 = 0;
    const start = (e: TouchEvent) => {
      x0 = e.touches[0]?.clientX ?? 0;
      y0 = e.touches[0]?.clientY ?? 0;
    };
    const end = (e: TouchEvent) => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - x0;
      const dy = (e.changedTouches[0]?.clientY ?? 0) - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? next : prev);
    };
    window.addEventListener('keydown', onKey);
    area?.addEventListener('touchstart', start, { passive: true });
    area?.addEventListener('touchend', end, { passive: true });
    router.prefetch(prev);
    router.prefetch(next);
    return () => {
      window.removeEventListener('keydown', onKey);
      area?.removeEventListener('touchstart', start);
      area?.removeEventListener('touchend', end);
    };
  }, [prev, next, replace, zone, router]);
  return null;
}
