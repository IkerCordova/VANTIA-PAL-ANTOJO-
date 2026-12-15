'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

const KEY = 'oc-intro-v1';

declare global {
  interface Window {
    __ocIntroDone?: boolean;
  }
}

export function markIntroDone() {
  window.__ocIntroDone = true;
  window.dispatchEvent(new Event('oc:intro-done'));
}

/**
 * Entrada cinematográfica (solo la primera visita de la sesión):
 *   negro → la marca se escribe → la línea se traza → el telón sube y la tinta brota.
 * Dura menos de 3 s, se salta con un toque o una tecla, y no existe con "reducir movimiento".
 */
export function Intro({ brand, studio }: { brand: string; studio: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const el = root.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === '1';
    } catch {}
    if (!el || reduced || seen) {
      setActive(false);
      markIntroDone();
      return;
    }

    document.documentElement.style.overflow = 'hidden';
    const split = SplitText.create(el.querySelector('[data-intro-brand]')!, { type: 'chars', mask: 'chars' });
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: finish,
    });
    tl.set(el, { autoAlpha: 1 })
      .from(split.chars, { yPercent: 120, duration: 1.1, stagger: 0.035 }, 0.2)
      .from('[data-intro-line]', { scaleX: 0, duration: 1.2, ease: 'expo.inOut' }, 0.45)
      .from('[data-intro-meta]', { autoAlpha: 0, y: 12, duration: 0.8, stagger: 0.08 }, 0.8)
      .add(() => markIntroDone(), 1.75)
      .to(el.querySelector('[data-intro-inner]'), { yPercent: -18, autoAlpha: 0, duration: 0.9, ease: 'expo.in' }, 1.7)
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 1.95);

    function finish() {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {}
      document.documentElement.style.overflow = '';
      setActive(false);
    }
    const skip = () => {
      if (!window.__ocIntroDone) markIntroDone();
      tl.progress(1);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip();
    };
    el.addEventListener('click', skip);
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('click', skip);
      window.removeEventListener('keydown', onKey);
      tl.kill();
      split.revert();
      document.documentElement.style.overflow = '';
    };
  }, []);

  if (!active) return null;

  return (
    <div
      ref={root}
      role="presentation"
      className="invisible fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-ink"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
    >
      <div data-intro-inner className="wrap flex flex-col items-center text-center">
        <p data-intro-meta className="label mb-8 text-ash">
          {studio ? `${studio} · ` : ''}Custom tattoos
        </p>
        <p data-intro-brand className="display text-[clamp(3.2rem,13vw,11rem)] leading-[0.85]">
          {brand}
        </p>
        <span data-intro-line className="mt-10 block h-px w-[min(60vw,420px)] origin-left bg-bone/60" />
        <p data-intro-meta className="label mt-8 text-ash">Tepic — Guadalajara</p>
      </div>
      <button
        type="button"
        data-intro-meta
        className="label absolute right-[var(--gutter)] bottom-[max(24px,env(safe-area-inset-bottom))] text-ash transition-colors hover:text-bone"
      >
        Saltar intro
      </button>
    </div>
  );
}
