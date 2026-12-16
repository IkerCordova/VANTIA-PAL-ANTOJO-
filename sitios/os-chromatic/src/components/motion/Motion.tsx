'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

let lenis: Lenis | null = null;
export const getLenis = () => lenis;

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Motor de movimiento del sitio:
 *  · scroll suave (Lenis) sincronizado con ScrollTrigger,
 *  · revelados declarativos con atributos, para que las secciones sigan siendo componentes de servidor:
 *      data-reveal            sube y aparece
 *      data-reveal="mask"     imagen que se descubre con una cortina
 *      data-split             titular que sube línea por línea
 *      data-parallax="0.15"   desplazamiento vertical relativo al scroll
 *      data-stagger           hijos directos que aparecen en cascada
 * Con "reducir movimiento" no se anima nada y todo queda visible.
 */
export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    if (prefersReducedMotion()) return;
    lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    if (window.__ocIntroActive) lenis.stop();
    const tick = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true });
    if (prefersReducedMotion()) return;

    let ctx: gsap.Context | null = null;
    const build = () => {
      ctx = gsap.context(() => {
        const ease = 'expo.out';

        gsap.utils.toArray<HTMLElement>('[data-split]').forEach((el) => {
          const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
          gsap.set(el, { opacity: 1 });
          gsap.from(split.lines, {
            yPercent: 110,
            duration: 1.3,
            ease,
            stagger: 0.09,
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          });
        });

        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
          const kind = el.dataset.reveal;
          if (kind === 'mask') {
            gsap.fromTo(
              el,
              { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 },
              { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } },
            );
            const img = el.querySelector('img');
            if (img) gsap.from(img, { scale: 1.25, duration: 2, ease, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
            return;
          }
          gsap.fromTo(
            el,
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.2, ease, delay: Number(el.dataset.delay ?? 0), scrollTrigger: { trigger: el, start: 'top 92%', once: true } },
          );
        });

        gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((el) => {
          gsap.from(el.children, {
            y: 28,
            opacity: 0,
            duration: 1,
            ease,
            stagger: 0.07,
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          });
        });

        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          const amount = Number(el.dataset.parallax || 0.15);
          gsap.fromTo(
            el,
            { yPercent: -amount * 50 },
            { yPercent: amount * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true } },
          );
        });
      });
    };
    // Durante una transición de página, los revelados esperan a que la tinta se retire.
    if (window.__ocTransitioning) window.addEventListener('oc:page-enter', build, { once: true });
    else build();

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      window.clearTimeout(refresh);
      window.removeEventListener('oc:page-enter', build);
      ctx?.revert();
    };
  }, [pathname]);

  return null;
}
