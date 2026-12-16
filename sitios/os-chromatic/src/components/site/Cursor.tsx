'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Cursor y magnetismo (solo con mouse o trackpad, nunca en pantallas táctiles):
 *
 *  · Punto central que sigue al puntero sin retraso y un aro que lo persigue con inercia.
 *  · Estados: sobre enlaces y botones el aro crece; sobre campos de texto se vuelve una línea;
 *    sobre cualquier elemento con data-cursor="Texto" se convierte en un disco con esa etiqueta
 *    ("Ver obra", "Arrastra", "Entrar"…). data-cursor="ver" equivale a "Ver obra".
 *  · Elementos con data-magnetic se acercan al puntero; su hijo data-magnetic-inner, un poco más.
 *
 * El cursor del sistema se conserva: es un acompañante, no un reemplazo, así que nunca
 * estorba la precisión ni la accesibilidad.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced || !dot.current || !ring.current || !disc.current || !text.current) return;
    const d = dot.current;
    const r = ring.current;
    const c = disc.current;
    const t = text.current;

    let x = -200, y = -200, rx = -200, ry = -200, raf = 0;
    let size = 36, sizeTarget = 36;
    let bar = 0, barTarget = 0;
    let label = '';
    let shown = false;

    // ── Magnetismo ──
    let magnet: HTMLElement | null = null;
    const release = (el: HTMLElement) => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
      const inner = el.querySelector<HTMLElement>('[data-magnetic-inner]');
      if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    };
    const pull = (el: HTMLElement, px: number, py: number) => {
      const b = el.getBoundingClientRect();
      const strength = Number(el.dataset.magnetic || 0.3);
      const dx = px - (b.left + b.width / 2);
      const dy = py - (b.top + b.height / 2);
      gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out' });
      const inner = el.querySelector<HTMLElement>('[data-magnetic-inner]');
      if (inner) gsap.to(inner, { x: dx * strength * 0.5, y: dy * strength * 0.5, duration: 0.6, ease: 'power3.out' });
    };

    const setLabel = (next: string) => {
      if (next === label) return;
      label = next;
      t.textContent = next;
      c.style.opacity = next ? '1' : '0';
      c.style.transform = `translate(-50%, -50%) scale(${next ? 1 : 0.2})`;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        rx = x;
        ry = y;
        shown = true;
        d.style.opacity = '1';
        r.style.opacity = '1';
      }
      evaluate(e.target as HTMLElement | null);
    };
    // Recalcula el estado según lo que hay bajo el puntero (al hacer scroll, abrir un modal o cambiar de página).
    const evaluate = (target: HTMLElement | null) => {
      const labelled = target?.closest<HTMLElement>('[data-cursor]');
      const raw = labelled?.dataset.cursor ?? '';
      const nextLabel = raw === 'ver' ? 'Ver obra' : raw === 'off' ? '' : raw;
      const field = target?.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, [contenteditable=true]');
      const interactive = target?.closest('a, button, [role=button], label, select, summary, [role=tab], [role=radio], [role=checkbox], input[type=range]');
      setLabel(nextLabel);
      if (nextLabel) {
        sizeTarget = 0;
        barTarget = 0;
      } else if (field) {
        sizeTarget = 0;
        barTarget = 1;
      } else {
        sizeTarget = interactive ? 58 : 36;
        barTarget = 0;
      }
      d.style.opacity = nextLabel || field ? '0' : '1';

      const m = target?.closest<HTMLElement>('[data-magnetic]') ?? null;
      if (m !== magnet) {
        if (magnet) release(magnet);
        magnet = m;
      }
      if (magnet) pull(magnet, x, y);
    };
    const leave = () => {
      shown = false;
      d.style.opacity = '0';
      r.style.opacity = '0';
      setLabel('');
      if (magnet) release(magnet);
      magnet = null;
    };
    let checkRaf = 0;
    const timers: number[] = [];
    const recheck = () => {
      if (!shown || checkRaf) return;
      checkRaf = requestAnimationFrame(() => {
        checkRaf = 0;
        evaluate(document.elementFromPoint(x, y) as HTMLElement | null);
      });
    };
    const down = () => {
      r.animate([{ scale: '1' }, { scale: '0.8' }, { scale: '1' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
      timers.push(window.setTimeout(recheck, 450), window.setTimeout(recheck, 1200));
    };

    const loop = () => {
      rx += (x - rx) * 0.17;
      ry += (y - ry) * 0.17;
      size += (sizeTarget - size) * 0.16;
      bar += (barTarget - bar) * 0.2;
      const w = Math.max(size, 2 * (1 - bar) + 2 * bar);
      const h = Math.max(size, 2 + bar * 26);
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      r.style.width = `${w}px`;
      r.style.height = `${h}px`;
      r.style.borderRadius = bar > 0.5 ? '1px' : '999px';
      c.parentElement!.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('scroll', recheck, { passive: true });
    window.addEventListener('oc:page-enter', recheck);
    window.addEventListener('popstate', recheck);
    document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(checkRaf);
      timers.forEach(clearTimeout);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('scroll', recheck);
      window.removeEventListener('oc:page-enter', recheck);
      window.removeEventListener('popstate', recheck);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[96] hidden [@media(pointer:fine)]:block">
      <div className="mix-blend-difference">
        <div ref={dot} className="absolute -top-[3px] -left-[3px] h-1.5 w-1.5 rounded-full bg-bone opacity-0 transition-opacity duration-300" />
        <div ref={ring} className="absolute top-0 left-0 border border-bone/80 opacity-0 transition-opacity duration-300" style={{ width: 36, height: 36, borderRadius: 999, translate: '-50% -50%' }} />
      </div>
      <div className="absolute top-0 left-0">
        <div
          ref={disc}
          className="absolute top-0 left-0 flex h-[92px] w-[92px] items-center justify-center rounded-full bg-bone text-ink opacity-0 transition-[opacity,transform] duration-500 ease-[var(--ease-luxe)]"
          style={{ transform: 'translate(-50%, -50%) scale(0.2)' }}
        >
          <span ref={text} className="label max-w-[76px] text-center text-[10px] leading-tight tracking-[0.14em]" />
        </div>
      </div>
    </div>
  );
}
