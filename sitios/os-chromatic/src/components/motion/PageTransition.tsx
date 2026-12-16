'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { INK_BLOB } from './ink-blob';

/**
 * TRANSICIÓN DE TINTA — el lenguaje de movimiento entre páginas.
 *
 *   Entrada   el pigmento brota del punto de clic (máscara de mancha de tinta) y la tinta
 *             negra lo sigue hasta cubrir la pantalla; aparece el nombre del destino.
 *   Movimiento  con la pantalla cubierta, el router cambia de página.
 *   Salida    el nombre se disuelve con distorsión líquida, la tinta sube y deja un instante
 *             de pigmento antes de mostrar la página nueva, que hace su propia entrada.
 *
 * Intercepta los clics en enlaces internos (no los que abren pestaña, descargan, van al
 * panel, cambian solo la consulta o abren una obra en el visor). Con "reducir movimiento"
 * es un fundido breve. Atrás/adelante del navegador no se interceptan.
 */

const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Inicio'],
  [/^\/experiencia/, 'La experiencia'],
  [/^\/artistas\/.+/, 'Artista'],
  [/^\/artistas/, 'Artistas'],
  [/^\/estilos/, 'Estilos'],
  [/^\/portafolio/, 'Galería'],
  [/^\/ink-lab/, 'Ink Lab'],
  [/^\/cotizar/, 'Tatuaje a medida'],
  [/^\/reservar/, 'Reserva'],
  [/^\/reserva\//, 'Tu cita'],
  [/^\/estudio/, 'El estudio'],
  [/^\/cuidados/, 'Cuidados'],
  [/^\/contacto/, 'Contacto'],
  [/^\/privacidad/, 'Privacidad'],
];
const titleFor = (path: string) => TITLES.find(([re]) => re.test(path))?.[1] ?? '';

declare global {
  interface Window {
    __ocTransitioning?: boolean;
  }
}

type Start = (href: string, origin?: { x: number; y: number }) => void;
let startRef: Start | null = null;
/** Navegar con la transición desde código (p. ej. al terminar un formulario). */
export const transitionTo: Start = (href, origin) => startRef?.(href, origin);

function shouldIntercept(e: MouseEvent): URL | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a) return null;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.transition === 'off') return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return null;
  if (/^\/(admin|api)(\/|$)/.test(url.pathname) || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return null;
  if (url.pathname === location.pathname) return null;
  // Las obras se abren en el visor superpuesto: sin cortina.
  if (/^\/portafolio\/[^/]+$/.test(url.pathname)) return null;
  return url;
}

export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<{ from: string; timer: number } | null>(null);
  const reveal = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pigment = el.querySelector<HTMLElement>('[data-layer="pigment"]')!;
    const ink = el.querySelector<HTMLElement>('[data-layer="ink"]')!;
    const title = el.querySelector<HTMLElement>('[data-layer="title"]')!;
    const turbulence = el.querySelector('feTurbulence');
    const displace = el.querySelector('feDisplacementMap');
    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tl: gsap.core.Timeline | null = null;

    const finishEnter = () => {
      window.__ocTransitioning = false;
      window.dispatchEvent(new Event('oc:page-enter'));
    };

    const start: Start = (href, origin) => {
      if (window.__ocIntroActive) return router.push(href);
      if (window.__ocTransitioning) return;
      const target = new URL(href, location.href);
      window.__ocTransitioning = true;
      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      title.textContent = titleFor(target.pathname);
      tl?.kill();
      gsap.set(el, { autoAlpha: 1 });
      const go = () => {
        pending.current = {
          from: location.pathname,
          // Si la página no llega, se descubre igual.
          timer: window.setTimeout(() => reveal.current(), 4500),
        };
        router.push(target.pathname + target.search + target.hash);
      };
      if (reduced()) {
        gsap.set([pigment, title], { autoAlpha: 0 });
        gsap.set(ink, { '--s': '400vmax', '--x': `${x}px`, '--y': `${y}px`, clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 0 });
        tl = gsap.timeline({ onComplete: go }).to(ink, { autoAlpha: 1, duration: 0.18 });
        return;
      }
      const cover = Math.hypot(window.innerWidth, window.innerHeight) * 3.2;
      gsap.set([pigment, ink], { '--x': `${x}px`, '--y': `${y}px`, '--s': '0px', clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1 });
      gsap.set(title, { autoAlpha: 0, yPercent: 30 });
      gsap.set(turbulence, { attr: { baseFrequency: '0.02 0.06' } });
      gsap.set(displace, { attr: { scale: 60 } });
      tl = gsap
        .timeline({ onComplete: go })
        .to(pigment, { '--s': `${cover}px`, duration: 0.8, ease: 'expo.inOut' }, 0)
        .to(ink, { '--s': `${cover}px`, duration: 0.8, ease: 'expo.inOut' }, 0.1)
        .to(title, { autoAlpha: 1, yPercent: 0, duration: 0.6, ease: 'expo.out' }, 0.42)
        .to(displace, { attr: { scale: 0 }, duration: 0.7, ease: 'power2.out' }, 0.42);
    };

    reveal.current = () => {
      if (pending.current) window.clearTimeout(pending.current.timer);
      pending.current = null;
      tl?.kill();
      if (reduced()) {
        tl = gsap.timeline({ onComplete: () => gsap.set(el, { autoAlpha: 0 }) }).to(ink, { autoAlpha: 0, duration: 0.25 });
        finishEnter();
        return;
      }
      tl = gsap
        .timeline({ onComplete: () => gsap.set(el, { autoAlpha: 0 }) })
        .to(displace, { attr: { scale: 90 }, duration: 0.5, ease: 'power2.in' }, 0)
        .to(title, { autoAlpha: 0, yPercent: -25, duration: 0.45, ease: 'power2.in' }, 0)
        .to(ink, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.85, ease: 'expo.inOut' }, 0.12)
        .to(pigment, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.85, ease: 'expo.inOut' }, 0.24)
        .add(finishEnter, 0.5);
    };

    startRef = start;
    const onClick = (e: MouseEvent) => {
      const url = shouldIntercept(e);
      if (!url) return;
      e.preventDefault();
      start(url.pathname + url.search + url.hash, { x: e.clientX, y: e.clientY });
    };
    // Captura en window: corre antes que el manejador de next/link, que respeta preventDefault.
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      startRef = null;
      tl?.kill();
    };
  }, [router]);

  // La página nueva ya está montada: dos cuadros para que pinte y se descubre.
  useEffect(() => {
    const p = pending.current;
    if (!p || p.from === pathname) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => reveal.current());
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [pathname]);

  const mask = {
    WebkitMaskImage: INK_BLOB,
    maskImage: INK_BLOB,
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskSize: 'var(--s) var(--s)',
    maskSize: 'var(--s) var(--s)',
    WebkitMaskPosition: 'calc(var(--x) - var(--s) / 2) calc(var(--y) - var(--s) / 2)',
    maskPosition: 'calc(var(--x) - var(--s) / 2) calc(var(--y) - var(--s) / 2)',
  } as React.CSSProperties;

  return (
    <div ref={root} aria-hidden className="pointer-events-none invisible fixed inset-0 z-[85] opacity-0">
      <svg className="absolute h-0 w-0" aria-hidden>
        <filter id="oc-liquid" x="-20%" y="-40%" width="140%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.06" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="60" />
        </filter>
      </svg>
      <div data-layer="pigment" className="absolute inset-0" style={{ ...mask, background: 'var(--pigment)', ['--s' as string]: '0px' }}>
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_30%,rgba(8,8,8,.0),rgba(8,8,8,.55))]" />
      </div>
      <div data-layer="ink" className="absolute inset-0 bg-ink" style={{ ...mask, ['--s' as string]: '0px' }} />
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden px-[var(--gutter)]">
        <p data-layer="title" className="display-italic text-center text-[clamp(3rem,11vw,10rem)] leading-none text-bone" style={{ filter: 'url(#oc-liquid)' }} />
      </div>
    </div>
  );
}
