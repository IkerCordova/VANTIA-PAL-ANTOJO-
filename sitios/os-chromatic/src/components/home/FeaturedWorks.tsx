'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import type { MediaRef } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger);

export interface WorkCard {
  slug: string;
  title: string;
  meta: string;
  image: MediaRef;
}

/**
 * Obra seleccionada. En escritorio la sección se fija y las piezas avanzan en horizontal
 * con el scroll, como una sala de exhibición. En móvil es un carrusel táctil con snap.
 */
export function FeaturedWorks({ works, total }: { works: WorkCard[]; total: number }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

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
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
      });
      gsap.utils.toArray<HTMLElement>('[data-work-card]', tr).forEach((card) => {
        gsap.fromTo(
          card.querySelector('[data-work-img]'),
          { scale: 1.18 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } },
        );
      });
      return () => delete tr.dataset.pinned;
    });
    return () => mm.revert();
  }, []);

  // GSAP envuelve la sección fijada en un "pin-spacer". El div exterior es de React y no se mueve,
  // así React puede retirar la sección al navegar sin chocar con el envoltorio de GSAP.
  return (
    <div>
      <section ref={section} className="relative overflow-hidden py-20 lg:flex lg:h-[100svh] lg:items-center lg:py-0" aria-labelledby="obra-titulo">
        <div ref={track} className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] [scrollbar-width:none] lg:gap-[4vw] lg:pb-6 lg:data-[pinned]:snap-none lg:data-[pinned]:overflow-visible lg:data-[pinned]:pb-0 lg:data-[pinned]:will-change-transform">
          <div className="flex w-[78vw] shrink-0 snap-start flex-col justify-between sm:w-[52vw] lg:w-[34vw] lg:py-[12vh]">
            <p className="label text-ash">Obra seleccionada</p>
            <div>
              <h2 id="obra-titulo" className="display my-8 text-[clamp(3rem,6.5vw,6.5rem)]">
                Piezas <span className="display-italic">a la medida.</span>
              </h2>
              <p className="max-w-sm text-bone-2">Neotradicional y full color pensados para la zona: composición que acompaña el cuerpo y color que se lee de lejos.</p>
            </div>
            <Link href="/portafolio" className="label link mt-8 inline-flex items-center gap-3 self-start">
              Ver las {total} piezas del portafolio <Icon name="arrow" size={14} />
            </Link>
          </div>

          {works.map((w, i) => (
            <Link
              key={w.slug}
              href={`/portafolio/${w.slug}`}
              data-work-card
              data-cursor="ver"
              scroll={false}
              className="group relative w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-auto"
            >
              <div className={i % 2 ? 'lg:mt-[10vh]' : 'lg:mb-[10vh]'}>
                <div className="relative aspect-[4/5] overflow-hidden lg:h-[62vh] lg:w-auto">
                  <div data-work-img className="absolute inset-0">
                    <Img media={w.image} fill sizes="(min-width: 1024px) 40vh, 78vw" imgClassName="transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]" />
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-6">
                  <p className="display-italic text-2xl">{w.title}</p>
                  <p className="label shrink-0 text-ash">{String(i + 1).padStart(2, '0')}</p>
                </div>
                <p className="label mt-2 text-ash">{w.meta}</p>
              </div>
            </Link>
          ))}
          <div className="w-px shrink-0 lg:w-[8vw]" aria-hidden />
        </div>
      </section>
    </div>
  );
}
