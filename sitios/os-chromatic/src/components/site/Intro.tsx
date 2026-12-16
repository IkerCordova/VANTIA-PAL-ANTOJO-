'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { createFullscreen } from '@/components/ink/gl';
import { getLenis } from '@/components/motion/Motion';
import { INTRO_FRAG } from './intro-shader';
import { SoundToggle } from './SoundToggle';

gsap.registerPlugin(SplitText);

/** Clave de sesión: la intro se ve una vez por sesión del navegador. */
export const INTRO_KEY = 'oc-intro-v2';
/** Tope de espera de la carga: pase lo que pase, a los 8 s se puede entrar. */
const LOAD_CAP_MS = 8000;

declare global {
  interface Window {
    __ocIntroDone?: boolean;
    __ocIntroActive?: boolean;
  }
}

export function markIntroDone() {
  if (window.__ocIntroDone) return;
  window.__ocIntroDone = true;
  window.dispatchEvent(new Event('oc:intro-done'));
}

/**
 * LA ENTRADA — como entrar a una exposición.
 *
 *   1 · El vacío: negro, partículas que aparecen, una línea de luz.
 *   2 · La tinta: los pigmentos brotan de la línea y se dispersan como en agua.
 *   3 · La marca: Os Chromatic aparece como si la tinta la descubriera.
 *   4 · "El arte no es estático." → "Cada pieza tiene una historia." → Entrar.
 *   Al entrar, la tinta se abre desde el punto de clic y deja ver el sitio.
 *
 * Unos 6 s; progreso de carga real (fuentes, imagen principal, página) con tope de 8 s;
 * se puede saltar en todo momento (botón o Esc); se recuerda durante la sesión; sonido
 * opcional apagado; con "reducir movimiento" es una pantalla quieta que se desvanece sola.
 */
export function Intro({ brand, studio, cities }: { brand: string; studio: string | null; cities: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const enterBtn = useRef<HTMLButtonElement>(null);
  const exitRef = useRef<(x?: number, y?: number, quick?: boolean) => void>(() => {});
  const [active, setActive] = useState(true);
  const [canEnter, setCanEnter] = useState(false);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || !html.classList.contains('intro')) {
      setActive(false);
      markIntroDone();
      return;
    }
    el.dataset.live = 'true';
    const cleanupFns: (() => void)[] = [];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.__ocIntroActive = true;
    getLenis()?.stop();
    html.style.overflow = 'hidden';
    el.focus({ preventScroll: true });

    // ── Escena WebGL ──
    const state = { particles: 0, line: 0, ink: 0, exit: 0, ox: 0.5, oy: 0.5 };
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const scene = canvas.current ? createFullscreen(canvas.current, INTRO_FRAG, { alpha: true }) : null;
    let raf = 0;
    const start = performance.now();
    if (scene) {
      const { gl, u, draw } = scene;
      gl.uniform1f(u('uSeed'), Math.random() * 30);
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const resize = () => scene.resize(coarse ? 0.5 : 0.6);
      resize();
      window.addEventListener('resize', resize);
      const render = (now: number) => {
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
        gl.uniform1f(u('uTime'), (now - start) / 1000 + 4);
        gl.uniform1f(u('uParticles'), state.particles);
        gl.uniform1f(u('uLine'), state.line);
        gl.uniform1f(u('uInk'), state.ink);
        gl.uniform1f(u('uExit'), state.exit);
        gl.uniform2f(u('uOrigin'), state.ox, state.oy);
        gl.uniform2f(u('uPointer'), pointer.x, pointer.y);
        draw();
        // El lienzo ya pinta el negro: el telón de respaldo deja de hacer falta.
        el.style.backgroundColor = 'transparent';
      };
      if (reduced) {
        Object.assign(state, { particles: 1, line: 0, ink: 0.85 });
        render(start + 9000);
      } else {
        const loop = (now: number) => {
          raf = requestAnimationFrame(loop);
          if (!document.hidden) render(now);
        };
        raf = requestAnimationFrame(loop);
      }
      const onMove = (e: PointerEvent) => {
        pointer.tx = e.clientX / window.innerWidth;
        pointer.ty = 1 - e.clientY / window.innerHeight;
      };
      window.addEventListener('pointermove', onMove, { passive: true });
      cleanupFns.push(() => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onMove);
      });
    } else {
      el.dataset.fallback = 'true';
    }

    // ── Progreso de carga real ──
    let loaded = false;
    let statementsDone = false;
    const shown = { v: 0 };
    const tasks: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true })),
      ...Array.from(document.querySelectorAll<HTMLImageElement>('main img[fetchpriority="high"], main [data-preload] img')).map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
        }),
      ),
    ];
    let done = 1; // el shader ya está compilado
    const total = tasks.length + 1;
    const setProgress = (p: number) => {
      gsap.to(shown, {
        v: p,
        duration: 0.8,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: () => {
          const n = Math.round(shown.v * 100);
          if (counter.current) counter.current.textContent = String(n).padStart(3, '0');
          if (bar.current) bar.current.style.transform = `scaleX(${shown.v})`;
        },
      });
    };
    const maybeEnter = () => {
      if (loaded && statementsDone) setCanEnter(true);
    };
    const markLoaded = () => {
      if (loaded) return;
      loaded = true;
      setProgress(1);
      maybeEnter();
    };
    setProgress(done / total);
    tasks.forEach((p) =>
      p.then(() => {
        done += 1;
        setProgress(done / total);
        if (done >= total) markLoaded();
      }),
    );
    const cap = window.setTimeout(markLoaded, LOAD_CAP_MS);

    // ── Marca descubierta por la tinta (máscaras SVG) ──
    const s = svg.current!;
    const fit = () => {
      const text = s.querySelector<SVGTextElement>('[data-brand-fill]');
      if (!text) return null;
      const b = text.getBBox();
      const pad = b.height * 0.12;
      s.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
      const drops = [0.08, 0.27, 0.48, 0.69, 0.9];
      const ra = s.querySelectorAll<SVGCircleElement>('[data-drop-a]');
      const rb = s.querySelectorAll<SVGCircleElement>('[data-drop-b]');
      drops.forEach((f, i) => {
        const cx = b.x + b.width * f;
        const cy = b.y + b.height * (0.35 + ((i * 37) % 30) / 100);
        ra[i]?.setAttribute('cx', String(cx));
        ra[i]?.setAttribute('cy', String(cy));
        rb[i]?.setAttribute('cx', String(cx));
        rb[i]?.setAttribute('cy', String(cy));
      });
      return b.width * 0.34;
    };

    const ui = el.querySelector('[data-intro-ui]');
    const st1 = el.querySelector('[data-statement="1"]')!;
    const st2 = el.querySelector('[data-statement="2"]')!;
    let tl: gsap.core.Timeline | null = null;
    let split1: SplitText | null = null;
    let split2: SplitText | null = null;
    let exiting = false;

    const remember = () => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {}
    };

    const finish = () => {
      remember();
      html.classList.remove('intro');
      html.style.overflow = '';
      window.__ocIntroActive = false;
      getLenis()?.start();
      setActive(false);
    };

    const exit = (x = window.innerWidth / 2, y = window.innerHeight / 2, quick = false) => {
      if (exiting) return;
      exiting = true;
      // Se recuerda desde que empieza la salida: si la persona recarga o navega durante el fundido, no vuelve a verla.
      remember();
      tl?.pause();
      markIntroDone();
      state.ox = x / window.innerWidth;
      state.oy = 1 - y / window.innerHeight;
      const out = gsap.timeline({ onComplete: finish });
      if (reduced) {
        out.to(el, { autoAlpha: 0, duration: 0.5, ease: 'power1.out' });
        return;
      }
      out.to(ui, { autoAlpha: 0, y: -16, duration: quick ? 0.35 : 0.6, ease: 'power2.in' }, 0);
      if (scene) {
        out.to(state, { ink: Math.max(state.ink, 0.7), duration: 0.4, ease: 'power1.out' }, 0);
        out.to(state, { exit: 1, duration: quick ? 1 : 1.6, ease: 'power2.inOut' }, quick ? 0.05 : 0.15);
      } else {
        out.fromTo(el, { clipPath: `circle(150% at ${x}px ${y}px)` }, { clipPath: `circle(0% at ${x}px ${y}px)`, duration: 1.1, ease: 'expo.inOut' }, 0.1);
      }
    };
    exitRef.current = exit;

    const run = (r: number | null) => {
      split1 = SplitText.create(st1, { type: 'words,chars', mask: 'chars' });
      split2 = SplitText.create(st2, { type: 'words,chars', mask: 'chars' });
      const dropsA = s.querySelectorAll('[data-drop-a]');
      const dropsB = s.querySelectorAll('[data-drop-b]');
      const R = r ?? 400;
      if (reduced) {
        // Sin desplazamientos: la marca está presente y las frases se suceden con un fundido.
        gsap.set([...dropsA, ...dropsB], { attr: { r: R * 1.6 } });
        tl = gsap.timeline();
        tl.to(st1, { autoAlpha: 1, duration: 0.4 }, 0.2)
          .to(st1, { autoAlpha: 0, duration: 0.4 }, 1.5)
          .to(st2, { autoAlpha: 1, duration: 0.4 }, 1.7)
          .add(() => {
            statementsDone = true;
            maybeEnter();
          }, 1.9)
          .add(() => exit(), 3.4);
        return;
      }
      gsap.set([st1, st2], { autoAlpha: 1 });
      gsap.set(split2.chars, { yPercent: 110 });
      tl = gsap.timeline();
      tl.to(state, { particles: 1, duration: 1.4, ease: 'sine.out' }, 0)
        .to(state, { line: 1, duration: 1.3, ease: 'expo.inOut' }, 0.35)
        .to(state, { ink: 1, duration: 3, ease: 'power2.out' }, 1.15)
        .fromTo(dropsA, { attr: { r: 0 } }, { attr: { r: R * 1.6 }, duration: 1.9, ease: 'power2.inOut', stagger: { each: 0.12, from: 'center' } }, 1.75)
        .fromTo(dropsB, { attr: { r: 0 } }, { attr: { r: R * 1.6 }, duration: 1.9, ease: 'power2.inOut', stagger: { each: 0.12, from: 'center' } }, 2.1)
        .fromTo(s, { scale: 1.08, y: 10 }, { scale: 1, y: 0, duration: 3.4, ease: 'power3.out', transformOrigin: '50% 50%' }, 1.75)
        .from(split1.chars, { yPercent: 110, duration: 0.9, stagger: 0.018, ease: 'expo.out' }, 3.35)
        .to(split1.chars, { yPercent: -110, duration: 0.6, stagger: 0.01, ease: 'expo.in' }, 4.55)
        .to(split2.chars, { yPercent: 0, duration: 0.9, stagger: 0.018, ease: 'expo.out' }, 5.0)
        .add(() => {
          statementsDone = true;
          maybeEnter();
        }, 5.7);
    };

    let cancelled = false;
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      run(fit());
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit(undefined, undefined, true);
    };
    // Con la marca lista, desplazarse también es entrar.
    const onWheel = (e: WheelEvent) => {
      if (statementsDone && loaded && Math.abs(e.deltaY) > 4) exit();
    };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
    const onTouchMove = (e: TouchEvent) => {
      if (statementsDone && loaded && Math.abs((e.touches[0]?.clientY ?? 0) - touchY) > 40) exit();
    };
    window.addEventListener('keydown', onKey);
    el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(cap);
      cancelAnimationFrame(raf);
      cleanupFns.forEach((f) => f());
      cleanupFns.length = 0;
      window.removeEventListener('keydown', onKey);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      tl?.kill();
      split1?.revert();
      split2?.revert();
      scene?.dispose();
      html.style.overflow = '';
      window.__ocIntroActive = false;
    };
  }, []);

  useEffect(() => {
    if (canEnter) enterBtn.current?.focus({ preventScroll: true });
  }, [canEnter]);

  if (!active) return null;

  const enter = (e: React.MouseEvent<HTMLButtonElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const keyboard = e.detail === 0;
    exitRef.current(keyboard ? b.left + b.width / 2 : e.clientX, keyboard ? b.top + b.height / 2 : e.clientY);
  };

  return (
    <div
      ref={root}
      data-intro
      role="dialog"
      aria-modal="true"
      aria-label={`Bienvenida a ${brand}`}
      tabIndex={-1}
      className="fixed inset-0 z-[100] bg-ink text-bone outline-none"
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      {/* Fondo sin WebGL: pigmentos estáticos. */}
      <div aria-hidden className="absolute inset-0 hidden bg-[radial-gradient(50%_30%_at_50%_50%,rgba(212,32,122,.35),transparent_70%),radial-gradient(40%_25%_at_35%_55%,rgba(106,47,224,.35),transparent_70%),radial-gradient(30%_20%_at_68%_46%,rgba(220,90,28,.25),transparent_70%)] [[data-fallback=true]_&]:block" />

      <div data-intro-ui className="relative flex h-full flex-col">
        <div className="wrap flex items-center justify-between pt-[max(18px,env(safe-area-inset-top))]">
          <p className="label text-ash">
            {brand}
            {studio ? <span className="hidden sm:inline"> · {studio}</span> : null}
          </p>
          <div className="flex items-center gap-6">
            <SoundToggle />
            <button type="button" onClick={() => exitRef.current(undefined, undefined, true)} className="label h-11 text-ash transition-colors hover:text-bone">
              Saltar intro
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-[var(--gutter)]">
          <svg ref={svg} viewBox="0 0 1200 300" className="w-[min(94vw,1240px)] overflow-visible" role="img" aria-label={brand}>
            <defs>
              <linearGradient id="oc-pigment" x1="0" x2="1" y1="0" y2="0.3">
                <stop offset="0" stopColor="#6a2fe0" />
                <stop offset="0.38" stopColor="#d4207a" />
                <stop offset="0.7" stopColor="#a3122f" />
                <stop offset="1" stopColor="#dc5a1c" />
              </linearGradient>
              <filter id="oc-inkedge" x="-30%" y="-80%" width="160%" height="260%">
                <feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="3" seed="7" />
                <feDisplacementMap in="SourceGraphic" scale="90" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              {(['a', 'b'] as const).map((k) => (
                <mask key={k} id={`oc-brand-${k}`} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
                  <g filter="url(#oc-inkedge)">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <circle key={i} {...{ [`data-drop-${k}`]: '' }} cx="600" cy="150" r="0" fill="#fff" />
                    ))}
                  </g>
                </mask>
              ))}
            </defs>
            {(['a', 'b'] as const).map((k) => (
              <g key={k} mask={`url(#oc-brand-${k})`}>
                <text
                  {...(k === 'b' ? { 'data-brand-fill': '' } : {})}
                  x="600"
                  y="200"
                  textAnchor="middle"
                  fontSize="200"
                  fill={k === 'a' ? 'url(#oc-pigment)' : '#f0ede7'}
                  style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.03em' }}
                >
                  Os <tspan fontStyle="italic">Chromatic</tspan>
                </text>
              </g>
            ))}
          </svg>

          <div className="relative mt-8 h-[1.3em] w-full text-center text-[clamp(1.35rem,3.4vw,2.6rem)] md:mt-10">
            <p data-statement="1" className="display-italic invisible absolute inset-x-0 top-0">
              El arte no es estático.
            </p>
            <p data-statement="2" className="display-italic invisible absolute inset-x-0 top-0">
              Cada pieza tiene una historia.
            </p>
          </div>
        </div>

        <div className="wrap grid grid-cols-[1fr_auto_1fr] items-end gap-4 pb-[max(22px,env(safe-area-inset-bottom))]">
          <div className="flex flex-col gap-2">
            <span className="label flex items-baseline gap-3 text-ash">
              <span className="hidden sm:inline">Cargando</span>
              <span ref={counter} className="index text-bone" aria-hidden>
                000
              </span>
            </span>
            <span className="relative block h-px w-24 overflow-hidden bg-line sm:w-40">
              <span ref={bar} className="pigment-line absolute inset-0 origin-left" style={{ transform: 'scaleX(0)' }} />
            </span>
          </div>
          <button
            ref={enterBtn}
            type="button"
            onClick={enter}
            data-magnetic="0.35"
            data-cursor="Entrar"
            aria-hidden={!canEnter}
            tabIndex={canEnter ? 0 : -1}
            className={`btn btn-line transition-[opacity,transform] duration-1000 ease-[var(--ease-luxe)] ${canEnter ? 'opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
          >
            <span data-magnetic-inner>Entrar a la experiencia</span>
          </button>
          <p className="label hidden justify-self-end text-right text-ash sm:block">{cities}</p>
        </div>
      </div>
    </div>
  );
}
