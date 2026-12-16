'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from '@/components/motion/Motion';
import { INK_BLOB } from '@/components/motion/ink-blob';
import { BodyMap } from '@/components/quote/BodyMap';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Img } from '@/components/ui/Img';
import type { EtapaExperiencia } from '@/content/experiencia';
import { cn } from '@/lib/cn';
import type { MediaRef } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger);

export interface ExperienceMedia {
  /** Tres obras reales para el abanico de "Descubre". */
  fan: MediaRef[];
  portrait: MediaRef | null;
  artistName: string | null;
  /** Servicio de consulta real (nombre y duración), si existe. */
  consult: { name: string; minutes: number } | null;
  create: MediaRef | null;
  /** Nombres de las etapas de la guía de cuidados. */
  care: string[];
}

const GLOW = ['var(--color-violet)', 'var(--color-magenta)', 'var(--color-orange)', 'var(--color-crimson)', 'var(--color-magenta)', 'var(--color-violet)'];
const STEP_NAMES = ['Estilo', 'Zona', 'Tamaño', 'Color y detalle', 'Artista y fecha', 'Idea', 'Referencias', 'Revisión'];
const FAN = ['translate(-104%, -44%) rotate(-10deg) scale(.9)', 'translate(-50%, -54%) rotate(0deg) scale(1)', 'translate(4%, -44%) rotate(10deg) scale(.9)'];
const MASK = { maskImage: INK_BLOB, WebkitMaskImage: INK_BLOB, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' } as const;
const T = 'transition-[transform,opacity,clip-path,filter] duration-[1.2s] ease-[var(--ease-luxe)] motion-reduce:transition-none';

function minutesText(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}

/**
 * Recorrido narrativo en seis etapas. En escritorio la composición visual queda fija a la
 * izquierda y cambia con cada etapa; un riel de progreso avanza con el scroll y el fondo
 * (numeral y luz de pigmento) cambia de etapa a etapa. En móvil cada etapa trae su propia
 * composición y una barra fija indica el avance.
 */
export function ExperienceStory({ stages, media }: { stages: EtapaExperiencia[]; media: ExperienceMedia }) {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 60%',
        end: 'bottom 60%',
        onUpdate: (st) => {
          if (fill.current) fill.current.style.transform = `scaleY(${st.progress})`;
          if (bar.current) bar.current.style.transform = `scaleX(${st.progress})`;
        },
      });
      gsap.utils.toArray<HTMLElement>('[data-stage]', el).forEach((s, i) => {
        ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => st.isActive && setActive(i) });
      });
    }, el);
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('oc:page-enter', refresh);
    return () => {
      window.removeEventListener('oc:page-enter', refresh);
      ctx.revert();
    };
  }, []);

  const go = (i: number) => {
    const target = root.current?.querySelectorAll<HTMLElement>('[data-stage]')[i];
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: 'smooth' });
  };

  /* ── Composiciones visuales (una por etapa) ─────────────────────────── */
  const visual = (id: EtapaExperiencia['id'], on: boolean) => {
    switch (id) {
      case 'descubre':
        return (
          <div className="relative h-full w-full">
            {media.fan.slice(0, 3).map((m, i) => (
              <div key={m.path} className={cn('absolute top-1/2 left-1/2 w-[46%] overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]', T, i === 1 && 'z-10')} style={{ aspectRatio: '4 / 5', transform: on ? FAN[i] : 'translate(-50%, -50%) rotate(0deg) scale(.86)' }}>
                <Img media={m} fill sizes="(min-width: 1024px) 18vw, 40vw" />
              </div>
            ))}
          </div>
        );
      case 'imagina':
        return (
          <div className="relative h-full w-full">
            {[
              { cls: 'inset-[10%] motion-safe:animate-[spin_70s_linear_infinite]', bg: 'radial-gradient(circle at 32% 30%, var(--color-orange), transparent 52%), radial-gradient(circle at 70% 68%, var(--color-magenta), transparent 58%), var(--color-violet)' },
              { cls: 'inset-[22%] mix-blend-screen opacity-70 motion-safe:animate-[spin_46s_linear_infinite_reverse]', bg: 'radial-gradient(circle at 60% 30%, var(--color-bone), transparent 35%), radial-gradient(circle at 30% 70%, var(--color-crimson), transparent 60%)' },
            ].map((l, i) => (
              <div key={i} aria-hidden className={cn('absolute', T)} style={{ inset: 0, transform: on ? 'scale(1)' : 'scale(.6)', opacity: on ? 1 : 0 }}>
                <div className={cn('absolute', l.cls)} style={{ background: l.bg, ...MASK }} />
              </div>
            ))}
            <div aria-hidden className="grain absolute inset-0 opacity-40" />
            <p className="label absolute bottom-0 left-0 text-ash">Pigmento · luz · textura</p>
          </div>
        );
      case 'disena':
        return (
          <div className="grid h-full w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-6">
            <div className={cn('mx-auto w-full max-w-[15rem]', T)} style={{ transform: on ? 'translateY(0)' : 'translateY(30px)', opacity: on ? 1 : 0 }}>
              <BodyMap value="forearm" side="front" interactive={false} />
            </div>
            <ol className="grid gap-2.5 border-l border-line pl-5">
              {STEP_NAMES.map((n, i) => (
                <li key={n} className={cn('flex items-baseline gap-3 transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] motion-reduce:transition-none', on ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0')} style={{ transitionDelay: on ? `${200 + i * 70}ms` : '0ms' }}>
                  <span className="index text-ash">{String(i + 1).padStart(2, '0')}</span>
                  <span className={cn('text-sm', i === 1 ? 'text-bone' : 'text-bone-2')}>{n}</span>
                </li>
              ))}
            </ol>
          </div>
        );
      case 'consulta':
        return (
          <div className="relative h-full w-full">
            {media.portrait && (
              <div className={cn('absolute inset-y-0 left-0 w-[78%] overflow-hidden', T)} style={{ clipPath: on ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)', filter: on ? 'grayscale(0)' : 'grayscale(1)' }}>
                <Img media={media.portrait} fill sizes="(min-width: 1024px) 28vw, 70vw" />
              </div>
            )}
            <div className={cn('glass absolute right-0 bottom-[12%] w-[62%] p-5', T)} style={{ transform: on ? 'translateY(0)' : 'translateY(24px)', opacity: on ? 1 : 0, transitionDelay: on ? '350ms' : '0ms' }}>
              <p className="label text-ash">{media.consult ? `${media.consult.name} · ${minutesText(media.consult.minutes)}` : 'Consulta con el artista'}</p>
              <p className="display mt-2 text-2xl leading-tight">{media.artistName ?? 'El artista'}</p>
              <p className="mt-2 text-sm text-bone-2">Idea, zona, tamaño y sesiones, antes de dibujar.</p>
            </div>
          </div>
        );
      case 'crea':
        return (
          <div className="relative h-full w-full overflow-hidden">
            {media.create && (
              <div className={cn('absolute inset-0 duration-[1.8s]', T)} style={{ clipPath: on ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)' }}>
                <Img media={media.create} fill sizes="(min-width: 1024px) 34vw, 90vw" />
              </div>
            )}
            <span aria-hidden className={cn('pigment-line absolute inset-y-0 w-px duration-[1.8s]', T)} style={{ left: on ? '100%' : '0%', opacity: on ? 0 : 1 }} />
          </div>
        );
      case 'cuidados':
        return (
          <div className="flex h-full w-full flex-col">
            <svg viewBox="0 0 200 200" className="min-h-0 w-full flex-1" aria-hidden>
              <defs>
                <linearGradient id="exp-care" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="var(--color-violet)" />
                  <stop offset=".5" stopColor="var(--color-magenta)" />
                  <stop offset="1" stopColor="var(--color-orange)" />
                </linearGradient>
              </defs>
              {media.care.map((_, i) => {
                const r = 30 + i * 15;
                const c = 2 * Math.PI * r;
                return (
                  <circle
                    key={i}
                    cx="100"
                    cy="100"
                    r={r}
                    fill="none"
                    stroke={i === media.care.length - 1 ? 'url(#exp-care)' : 'var(--color-line-2)'}
                    strokeWidth={i === media.care.length - 1 ? 1.4 : 0.8}
                    strokeDasharray={c}
                    strokeDashoffset={on ? 0 : c}
                    transform="rotate(-90 100 100)"
                    className="transition-[stroke-dashoffset] duration-[1.6s] ease-[var(--ease-luxe)] motion-reduce:transition-none"
                    style={{ transitionDelay: on ? `${i * 140}ms` : '0ms' }}
                  />
                );
              })}
            </svg>
            <ol className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-line pt-4">
              {media.care.map((c, i) => (
                <li key={c} className={cn('flex items-baseline gap-3 transition-opacity duration-700 motion-reduce:transition-none', on ? 'opacity-100' : 'opacity-0')} style={{ transitionDelay: on ? `${300 + i * 120}ms` : '0ms' }}>
                  <span className="index text-ash">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-sm text-bone-2">{c}</span>
                </li>
              ))}
            </ol>
          </div>
        );
    }
  };

  return (
    <div ref={root} className="relative">
      {/* Avance fijo en móvil */}
      <div className="sticky top-[calc(var(--header-h)+6px)] z-20 mx-[var(--gutter)] mb-6 lg:hidden">
        <div className="glass flex items-baseline justify-between gap-4 px-4 py-3">
          <span className="label text-ash">
            {stages[active].n} / {String(stages.length).padStart(2, '0')}
          </span>
          <span className="label text-bone">{stages[active].nombre}</span>
        </div>
        <span className="block h-px bg-line">
          <span ref={bar} className="pigment-line block h-px origin-left" style={{ transform: 'scaleX(0)' }} />
        </span>
      </div>

      <div className="wrap lg:grid lg:grid-cols-12 lg:gap-10">
        {/* Escenario fijo (escritorio) */}
        <div className="hidden lg:col-span-6 lg:block">
          <div className="sticky top-0 isolate flex h-[100svh] items-center">
            {/* Fondo: numeral y luz de pigmento por etapa */}
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
              {stages.map((s, i) => (
                <div key={s.id} className={cn('absolute inset-0 transition-opacity duration-[1.4s] ease-[var(--ease-luxe)]', i === active ? 'opacity-100' : 'opacity-0')}>
                  <div className="absolute top-1/2 left-1/2 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[90px]" style={{ background: `radial-gradient(circle, ${GLOW[i]}, transparent 65%)` }} />
                  <p className={cn('display absolute top-[7vh] -left-[1vw] text-[42vh] leading-none text-transparent [-webkit-text-stroke:1px_var(--color-line-2)] transition-[transform,filter] duration-[1.4s] ease-[var(--ease-luxe)] motion-reduce:transition-none', i === active ? 'translate-y-0 blur-0' : 'translate-y-8 blur-md')}>{s.n}</p>
                </div>
              ))}
            </div>

            <div className="relative aspect-[4/5] h-[64svh] max-w-[calc(100%-9rem)]">
              {stages.map((s, i) => (
                <div key={s.id} className={cn('absolute inset-0 transition-opacity duration-700', i === active ? 'opacity-100' : 'pointer-events-none opacity-0')} aria-hidden={i !== active}>
                  {visual(s.id, i === active)}
                </div>
              ))}
            </div>

            {/* Riel de progreso */}
            <nav aria-label="Etapas" className="absolute top-1/2 right-0 -translate-y-1/2">
              <span aria-hidden className="absolute top-1 bottom-1 left-[3px] w-px bg-line" />
              <span ref={fill} aria-hidden className="pigment-line absolute top-1 bottom-1 left-[3px] w-px origin-top" style={{ transform: 'scaleY(0)', background: 'linear-gradient(var(--color-violet), var(--color-magenta), var(--color-orange))' }} />
              <ol className="relative grid gap-7">
                {stages.map((s, i) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => go(i)} aria-current={i === active ? 'step' : undefined} className="group flex items-center gap-4">
                      <span className={cn('h-[7px] w-[7px] rounded-full border transition-colors duration-500', i <= active ? 'border-bone bg-bone' : 'border-line-2 bg-ink')} />
                      <span className={cn('label transition-colors duration-500', i === active ? 'text-bone' : 'text-ash group-hover:text-bone-2')}>
                        {s.n} {s.nombre}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>

        {/* Texto por etapa */}
        <div className="lg:col-span-5 lg:col-start-8">
          {stages.map((s, i) => {
            const on = i === active;
            return (
              <section key={s.id} data-stage aria-labelledby={`etapa-${s.id}`} className="py-14 first:pt-0 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-24">
                <div className="mb-10 aspect-[4/5] w-full lg:hidden">{visual(s.id, on)}</div>
                <div className={cn('transition-opacity duration-700 ease-[var(--ease-luxe)]', on ? 'lg:opacity-100' : 'lg:opacity-30')}>
                  <p className="label flex items-center gap-4 text-ash">
                    <span className="index text-bone">{s.n}</span>
                    <span className={cn('h-px bg-line transition-[width] duration-700 ease-[var(--ease-luxe)]', on ? 'w-16' : 'w-6')} />
                    {s.nombre}
                  </p>
                  <h2 id={`etapa-${s.id}`} className="display mt-6 text-[clamp(3rem,6vw,6.2rem)] leading-[0.92]">
                    <span className={cn('block transition-[letter-spacing] duration-[1.2s] ease-[var(--ease-luxe)]', on ? 'tracking-tight' : 'tracking-normal')}>{s.titulo[0]}</span>
                    <span className={cn('display-italic block transition-colors duration-700', on ? 'text-bone' : 'text-ash')}>{s.titulo[1]}</span>
                  </h2>
                  <p className="mt-8 max-w-md text-lg leading-relaxed text-bone-2">{s.texto}</p>
                  <Link href={s.cta.href} className="btn btn-line mt-10" data-magnetic="0.2">
                    <span>{s.cta.label}</span> <ArrowSwap />
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
