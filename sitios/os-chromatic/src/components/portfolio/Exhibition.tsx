'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Img } from '@/components/ui/Img';
import type { MediaRef } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger);

export interface ExhibitionWork {
  slug: string;
  title: string;
  meta: string;
  artist?: string;
  image: MediaRef;
}

// Alturas y desfases de la sala: la secuencia no es una cuadrícula, es un recorrido.
const HANG = [
  { h: 'lg:h-[66vh]', y: 'lg:mb-[9vh]' },
  { h: 'lg:h-[50vh]', y: 'lg:mt-[16vh]' },
  { h: 'lg:h-[72vh]', y: 'lg:mt-[2vh]' },
  { h: 'lg:h-[56vh]', y: 'lg:mb-[14vh]' },
];

/**
 * Sala de exhibición horizontal. En escritorio la sección se fija y las piezas avanzan con el
 * scroll a distintas alturas y escalas, con una barra de recorrido; en móvil es un carrusel
 * táctil con imán. Con "reducir movimiento" también es un carrusel normal.
 */
export function Exhibition({ works, intro, label }: { works: ExhibitionWork[]; intro: React.ReactNode; label: string }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = section.current;
    const tr = track.current;
    if (!el || !tr) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      tr.dataset.pinned = 'true';
      const distance = () => tr.scrollWidth - window.innerWidth;
      const tween = gsap.to(tr, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          // Aquí el scroll lo mueve Lenis en el mismo cuadro que ScrollTrigger, así que fijar con
          // transform va sincronizado y, a diferencia de position: fixed, no cuenta como CLS.
          pinType: 'transform',
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: (st) => progress.current && (progress.current.style.transform = `scaleX(${st.progress})`),
        },
      });
      gsap.utils.toArray<HTMLElement>('[data-ex-card]', tr).forEach((card) => {
        gsap.fromTo(card.querySelector('[data-ex-img]'), { scale: 1.22 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        gsap.fromTo(card.querySelector('[data-ex-caption]'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 85%', end: 'left 55%', scrub: true } });
      });
      return () => delete tr.dataset.pinned;
    });
    return () => mm.revert();
  }, []);

  // GSAP envuelve la sección fijada en un "pin-spacer": el div exterior es de React y no se
  // mueve, así React puede retirar la sección al navegar sin chocar con el envoltorio.
  return (
    <div>
      <section ref={section} className="relative overflow-hidden py-16 lg:flex lg:h-[100svh] lg:items-center lg:py-0" aria-label={label}>
        <div
          ref={track}
          className="no-scrollbar flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-5 overflow-x-auto px-[var(--gutter)] lg:gap-[4.5vw] lg:pb-6 lg:data-[pinned]:snap-none lg:data-[pinned]:overflow-visible lg:data-[pinned]:pb-0 lg:data-[pinned]:will-change-transform"
        >
          <div className="flex w-[80vw] shrink-0 snap-start flex-col justify-between sm:w-[52vw] lg:w-[34vw] lg:py-[12vh]">{intro}</div>

          {works.map((w, i) => {
            const hang = HANG[i % HANG.length];
            return (
              <Link
                key={w.slug}
                href={`/portafolio/${w.slug}`}
                data-ex-card
                data-cursor="ver"
                scroll={false}
                className={`group relative w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-auto ${hang.y}`}
              >
                <div className={`relative overflow-hidden lg:w-auto ${hang.h}`} style={{ aspectRatio: `${w.image.width} / ${w.image.height}` }}>
                  <div data-ex-img className="absolute inset-0">
                    <Img media={w.image} fill sizes="(min-width: 1024px) 46vh, 78vw" imgClassName="transition-[transform,filter] duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]" />
                  </div>
                  <div className="absolute inset-0 bg-ink/0 transition-colors duration-700 group-hover:bg-ink/25" />
                </div>
                <div data-ex-caption className="mt-4">
                  <div className="flex items-baseline justify-between gap-6">
                    <p className="display-italic text-2xl lg:text-3xl">{w.title}</p>
                    <p className="index shrink-0 text-ash">
                      {String(i + 1).padStart(2, '0')} / {String(works.length).padStart(2, '0')}
                    </p>
                  </div>
                  <p className="label mt-2 text-ash">
                    {w.artist ? `${w.artist} · ` : ''}
                    {w.meta}
                  </p>
                </div>
              </Link>
            );
          })}
          <div className="w-px shrink-0 lg:w-[10vw]" aria-hidden />
        </div>
        <div aria-hidden className="absolute inset-x-[var(--gutter)] bottom-8 hidden h-px bg-line lg:block">
          <span ref={progress} className="pigment-line absolute inset-0 origin-left" style={{ transform: 'scaleX(0)' }} />
        </div>
      </section>
    </div>
  );
}
