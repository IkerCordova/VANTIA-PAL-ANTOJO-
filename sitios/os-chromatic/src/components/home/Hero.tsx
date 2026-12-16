'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { InkCanvas } from '@/components/ink/InkCanvas';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Img } from '@/components/ui/Img';
import type { MediaRef } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface HeroWork {
  href: string;
  title: string;
  meta: string;
  image: MediaRef;
}

/**
 * UN LIENZO VIVO
 *
 * Portada a pantalla completa: tinta que reacciona al puntero, obra real en capas con
 * profundidad y una "lente cromática": la pieza principal se ve en grises y el color aparece
 * solo donde pasa el puntero (en táctil, la lente deriva sola y se arrastra con el dedo).
 * Es la idea de la marca: el color existe donde hay tinta.
 */
export function Hero({
  brand,
  studio,
  cities,
  styles,
  works,
  videoUrl,
}: {
  brand: string;
  studio: string | null;
  cities: string;
  styles: string[];
  works: HeroWork[];
  videoUrl: string | null;
}) {
  const root = useRef<HTMLElement>(null);
  const [reveal, setReveal] = useState(0);
  const [main, second, third] = works;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const lensEl = el.querySelector<HTMLElement>('[data-lens]');
    let ctx: gsap.Context | null = null;
    let raf = 0;

    // ── Profundidad y lente ──
    const p = { x: 0, y: 0, tx: 0, ty: 0 };
    const lens = { x: 50, y: 42, r: 0, tx: 50, ty: 42, tr: 22 };
    let over = false;
    let dragging = false;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - last);
      last = now;
      if (!fine) {
        // Deriva lenta de la lente en pantallas táctiles cuando no se toca.
        if (!dragging) {
          const t = now / 1000;
          lens.tx = 50 + Math.cos(t * 0.35) * 22;
          lens.ty = 45 + Math.sin(t * 0.5) * 22;
        }
        lens.tr = dragging ? 30 : 24;
      } else if (!over) {
        const t = now / 1000;
        lens.tx = 50 + Math.cos(t * 0.3) * 18;
        lens.ty = 45 + Math.sin(t * 0.42) * 20;
        lens.tr = 16;
      }
      const k = 1 - Math.pow(0.9, dt / 16);
      p.x += (p.tx - p.x) * k * 0.8;
      p.y += (p.ty - p.y) * k * 0.8;
      lens.x += (lens.tx - lens.x) * k;
      lens.y += (lens.ty - lens.y) * k;
      lens.r += (lens.tr - lens.r) * k * 0.7;
      el.style.setProperty('--px', p.x.toFixed(4));
      el.style.setProperty('--py', p.y.toFixed(4));
      lensEl?.style.setProperty('--mx', `${lens.x.toFixed(2)}%`);
      lensEl?.style.setProperty('--my', `${lens.y.toFixed(2)}%`);
      lensEl?.style.setProperty('--r', `${lens.r.toFixed(2)}%`);
    };

    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        p.tx = ((e.clientX - b.left) / b.width - 0.5) * 2;
        p.ty = ((e.clientY - b.top) / b.height - 0.5) * 2;
      }
      if (!lensEl) return;
      const r = lensEl.getBoundingClientRect();
      const lx = ((e.clientX - r.left) / r.width) * 100;
      const ly = ((e.clientY - r.top) / r.height) * 100;
      const near = lx > -25 && lx < 125 && ly > -25 && ly < 125;
      if (fine) {
        over = near;
        if (near) {
          lens.tx = lx;
          lens.ty = ly;
          lens.tr = lx > 0 && lx < 100 && ly > 0 && ly < 100 ? 30 : 18;
        }
      } else if (dragging) {
        lens.tx = Math.max(0, Math.min(100, lx));
        lens.ty = Math.max(0, Math.min(100, ly));
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !lensEl?.contains(e.target as Node)) return;
      dragging = true;
      const r = lensEl.getBoundingClientRect();
      lens.tx = ((e.clientX - r.left) / r.width) * 100;
      lens.ty = ((e.clientY - r.top) / r.height) * 100;
    };
    const onUp = () => (dragging = false);

    if (reduced) {
      // Sin animación: la pieza se muestra a color completo.
      lensEl?.style.setProperty('--r', '160%');
    } else {
      raf = requestAnimationFrame(tick);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
    }

    // ── Entrada y salida ──
    const play = () => {
      setReveal(1);
      if (reduced) return;
      ctx = gsap.context(() => {
        const lines = gsap.utils.toArray<HTMLElement>('[data-hero-line]');
        const splits = lines.map((l) => SplitText.create(l, { type: 'chars', mask: 'chars' }));
        gsap.set('[data-hero-title]', { opacity: 1 });
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        // Movimiento de cámara: el escenario se acerca y se asienta.
        tl.fromTo('[data-hero-stage]', { scale: 1.14 }, { scale: 1, duration: 2.6, ease: 'power3.out' }, 0);
        splits.forEach((s, i) => tl.from(s.chars, { yPercent: 118, duration: 1.4, stagger: 0.03 }, 0.15 + i * 0.14));
        tl.from('[data-hero-pigment]', { yPercent: 110, duration: 1.5 }, 0.15 + splits.length * 0.14 - 0.05);
        tl.fromTo('[data-hero-art]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.7, ease: 'expo.inOut', stagger: 0.14 }, 0.2)
          .from('[data-hero-art] img', { scale: 1.35, duration: 2.4, stagger: 0.14 }, 0.2)
          .from('[data-hero-fade]', { autoAlpha: 0, y: 20, duration: 1.1, stagger: 0.08 }, 0.75);

        // Salida con scroll: cada capa se mueve a su velocidad.
        const st = { trigger: el, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to('[data-hero-title]', { yPercent: -22, ease: 'none', scrollTrigger: st });
        gsap.to('[data-hero-depth="far"]', { yPercent: -10, ease: 'none', scrollTrigger: st });
        gsap.to('[data-hero-depth="mid"]', { yPercent: -28, ease: 'none', scrollTrigger: st });
        gsap.to('[data-hero-depth="near"]', { yPercent: -55, ease: 'none', scrollTrigger: st });
        gsap.to('[data-hero-ink]', { opacity: 0.25, ease: 'none', scrollTrigger: st });
      }, el);
    };

    if (window.__ocIntroDone) play();
    else window.addEventListener('oc:intro-done', play, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('oc:intro-done', play);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      ctx?.revert();
    };
  }, []);

  const depth = (d: number) => ({ transform: `translate3d(calc(var(--px, 0) * ${-d}px), calc(var(--py, 0) * ${-d}px), 0)` });

  return (
    <section ref={root} data-cursor-zone className="relative isolate h-[100svh] min-h-[600px] overflow-hidden" aria-labelledby="hero-titulo">
      <div data-hero-stage className="absolute inset-0 -z-10 will-change-transform">
        <div data-hero-ink className="absolute -inset-[3%]" style={depth(10)}>
          {videoUrl ? (
            <video className="absolute inset-0 h-full w-full object-cover opacity-60" src={videoUrl} autoPlay muted loop playsInline aria-hidden />
          ) : null}
          <InkCanvas reveal={reveal} className={videoUrl ? 'mix-blend-screen' : undefined} />
        </div>
        {/* Luz que sigue al puntero */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-70 mix-blend-soft-light"
          style={{ background: 'radial-gradient(40vmax 40vmax at calc(50% + var(--px, 0) * 30%) calc(45% + var(--py, 0) * 30%), rgba(240,237,231,.22), transparent 70%)' }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-ink)_88%,transparent)_0%,color-mix(in_oklab,var(--color-ink)_45%,transparent)_45%,transparent_75%)]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />

        {/* Obra en capas */}
        {main && (
          <div data-hero-depth="far" className="absolute inset-x-0 top-0 h-[60svh] lg:inset-x-auto lg:top-[15vh] lg:right-[7vw] lg:h-auto lg:w-[29vw] lg:max-w-[540px]" style={depth(22)}>
            <Link href={main.href} data-cursor="ver" className="group block h-full lg:h-auto" aria-label={`Ver obra: ${main.title}`}>
              <div data-hero-art data-lens data-preload className="relative h-full overflow-hidden lg:aspect-[4/5] lg:h-auto" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
                <Img media={main.image} fill sizes="(min-width: 1024px) 30vw, 100vw" priority imgClassName="grayscale-[.92] contrast-[1.08] brightness-[.82]" />
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{
                    WebkitMaskImage: 'radial-gradient(circle at var(--mx, 50%) var(--my, 45%), #000 calc(var(--r, 0%) * .55), transparent var(--r, 0%))',
                    maskImage: 'radial-gradient(circle at var(--mx, 50%) var(--my, 45%), #000 calc(var(--r, 0%) * .55), transparent var(--r, 0%))',
                  }}
                >
                  <Img media={main.image} fill sizes="(min-width: 1024px) 30vw, 100vw" priority imgClassName="saturate-[1.15]" />
                </div>
                <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-gradient-to-t from-ink/90 to-transparent p-5 pt-16 transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:translate-y-0 group-focus-visible:translate-y-0 lg:block">
                  <p className="display-italic text-2xl">{main.title}</p>
                  <p className="label mt-2 text-bone-2">{main.meta}</p>
                </div>
              </div>
            </Link>
            {/* En móvil la obra se funde con el negro bajo el título. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/85 to-transparent lg:hidden" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-b from-transparent via-ink/70 to-ink lg:hidden" />
            <p data-hero-fade className="label mt-4 hidden items-center gap-3 text-ash lg:flex">
              <span className="h-px w-8 bg-line-2" aria-hidden /> Pasa el puntero: el color aparece donde hay tinta
            </p>
          </div>
        )}
        {second && (
          <div data-hero-depth="mid" className="absolute top-[11vh] left-[46vw] hidden w-[10vw] max-w-[190px] lg:block" style={depth(44)}>
            <Link href={second.href} data-cursor="ver" className="group block" aria-label={`Ver obra: ${second.title}`}>
              <div data-hero-art className="relative aspect-[3/4] overflow-hidden" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
                <Img media={second.image} fill sizes="12vw" imgClassName="saturate-[.35] transition-[filter,transform] duration-1000 ease-[var(--ease-luxe)] group-hover:saturate-100 group-hover:scale-105" />
              </div>
            </Link>
          </div>
        )}
        {third && (
          <div data-hero-depth="near" className="absolute top-[9vh] right-[2.5vw] hidden w-[8vw] max-w-[150px] lg:block" style={depth(70)}>
            <Link href={third.href} data-cursor="ver" className="group block" aria-label={`Ver obra: ${third.title}`}>
              <div data-hero-art className="relative aspect-[4/5] overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
                <Img media={third.image} fill sizes="9vw" imgClassName="saturate-[.35] transition-[filter,transform] duration-1000 ease-[var(--ease-luxe)] group-hover:saturate-100 group-hover:scale-105" />
              </div>
            </Link>
          </div>
        )}
      </div>

      <div className="wrap pointer-events-none relative flex h-full flex-col justify-end pt-[calc(var(--header-h)+24px)] pb-24 md:pb-28">
        <p data-hero-fade className="label mb-6 hidden flex-wrap items-center gap-x-4 gap-y-2 text-bone-2 sm:flex md:mb-8">
          <span>{studio ? `${brand} — ${studio}` : brand}</span>
          <span aria-hidden className="h-px w-8 bg-line-2" />
          <span>{cities}</span>
        </p>
        <h1
          id="hero-titulo"
          data-hero-title
          className="display text-[clamp(3.6rem,15.5vw,6.8rem)] leading-[0.86] [html.js:not(.reduce-motion)_&]:opacity-0 md:text-[clamp(5rem,10.5vw,11.5rem)]"
        >
          <span className="sr-only">{brand}: </span>
          <span data-hero-line className="block">
            Tu cuerpo.
          </span>
          <span data-hero-line className="display-italic block pl-[8vw] md:pl-[11vw]">
            Tu lienzo.
          </span>
          <span className="block pl-[2vw] md:pl-[4vw]">
            <span data-hero-line>Tu</span>{' '}
            {/* El pigmento no se corta en letras (perdería el degradado): sube como bloque. */}
            <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
              <span data-hero-pigment className="display-italic pigment-text inline-block pr-[0.08em]">
                historia.
              </span>
            </span>
          </span>
        </h1>
        <div className="mt-8 flex flex-col gap-6 md:mt-10 lg:flex-row lg:items-end lg:justify-between">
          <p data-hero-fade className="max-w-[30rem] text-[16px] leading-relaxed text-bone-2 md:text-lg">
            Custom tattoos de {studio ?? brand}: neotradicional, full color, new school y blackwork, dibujados para tu cuerpo.
          </p>
          <div data-hero-fade className="pointer-events-auto flex flex-col gap-3 sm:flex-row">
            <Link href="/portafolio" className="btn btn-solid" data-magnetic>
              <span data-magnetic-inner className="flex items-center gap-3">
                Descubre el arte <ArrowSwap />
              </span>
            </Link>
            <Link href="/reservar" className="btn btn-line" data-magnetic>
              <span data-magnetic-inner>Reserva tu sesión</span>
            </Link>
          </div>
        </div>
      </div>

      <div data-hero-fade className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center pb-[max(18px,env(safe-area-inset-bottom))]">
        <span className="label flex flex-col items-center gap-3 text-ash">
          Desliza
          <span aria-hidden className="relative block h-9 w-px overflow-hidden bg-line">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollcue_2.2s_var(--ease-cine)_infinite] bg-bone" />
          </span>
        </span>
      </div>
      {styles.length > 0 && (
        <p data-hero-fade aria-hidden className="label pointer-events-none absolute top-1/2 left-[calc(var(--gutter)*0.35)] hidden -translate-y-1/2 -rotate-180 text-ash [writing-mode:vertical-rl] xl:block">
          {styles.join(' · ')}
        </p>
      )}
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}60%,100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}
