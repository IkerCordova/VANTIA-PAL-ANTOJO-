'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { InkCanvas } from '@/components/ink/InkCanvas';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import type { MediaRef } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger, SplitText);

export function Hero({
  studio,
  cities,
  lead,
  featured,
}: {
  studio: string | null;
  cities: string;
  lead: string;
  featured: { href: string; title: string; meta: string; image: MediaRef } | null;
}) {
  const root = useRef<HTMLElement>(null);
  const [reveal, setReveal] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ctx: gsap.Context | null = null;

    const play = () => {
      setReveal(1);
      if (reduced) return;
      ctx = gsap.context(() => {
        const title = SplitText.create('[data-hero-title]', { type: 'lines,chars', mask: 'lines' });
        gsap.set('[data-hero-title]', { opacity: 1 });
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.from(title.chars, { yPercent: 115, duration: 1.4, stagger: 0.028 }, 0.1)
          .from('[data-hero-fade]', { autoAlpha: 0, y: 18, duration: 1.1, stagger: 0.08 }, 0.55)
          .fromTo('[data-hero-card]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.3)
          .from('[data-hero-card] img', { scale: 1.3, duration: 2.2 }, 0.3);
        // Parallax al salir: el titular sube más lento que la página.
        gsap.to('[data-hero-title]', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('[data-hero-card]', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
      }, el);
    };

    if (window.__ocIntroDone) play();
    else window.addEventListener('oc:intro-done', play, { once: true });
    return () => {
      window.removeEventListener('oc:intro-done', play);
      ctx?.revert();
    };
  }, []);

  return (
    <section ref={root} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden" aria-labelledby="hero-titulo">
      <div className="absolute inset-0 -z-10">
        <InkCanvas reveal={reveal} />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-ink)_85%,transparent)_0%,color-mix(in_oklab,var(--color-ink)_40%,transparent)_40%,transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,var(--color-ink)_0%,color-mix(in_oklab,var(--color-ink)_78%,transparent)_42%,transparent_72%)] lg:hidden" />
      </div>

      <div className="wrap flex flex-1 flex-col justify-end gap-10 pt-[calc(var(--header-h)+48px)] pb-10 md:pb-14 lg:grid lg:grid-cols-12 lg:items-end lg:gap-8">
        <div className="lg:col-span-9">
          <p data-hero-fade className="label mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-bone-2">
            <span>{studio ? `${studio} · Custom tattoos` : 'Custom tattoos'}</span>
            <span aria-hidden className="h-px w-8 bg-line-2" />
            <span>{cities}</span>
          </p>
          <h1 id="hero-titulo" data-hero-title className="display text-[17.5vw] leading-[0.84] whitespace-nowrap opacity-0 sm:text-[15vw] lg:text-[11.6vw] 2xl:text-[12.5rem] [html.reduce-motion_&]:opacity-100">
            Os
            <br />
            <span className="display-italic">Chromatic</span>
          </h1>
          <p data-hero-fade className="mt-7 max-w-[34rem] text-[17px] leading-relaxed text-bone-2 md:text-lg">
            {lead}
          </p>
          <div data-hero-fade className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/portafolio" className="btn btn-solid">
              Explorar el trabajo <Icon name="arrow" size={16} />
            </Link>
            <Link href="/reservar" className="btn btn-line">
              Reservar sesión
            </Link>
          </div>
        </div>

        {featured && (
          <Link
            href={featured.href}
            data-cursor="ver"
            className="group relative hidden self-end lg:col-span-3 lg:col-start-10 lg:block"
            aria-label={`Ver obra: ${featured.title}`}
          >
            <div data-hero-card className="relative aspect-[4/5] overflow-hidden" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
              <Img media={featured.image} fill sizes="(min-width: 1024px) 24vw, 0px" priority imgClassName="transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-105" />
            </div>
            <div data-hero-fade className="mt-4 flex flex-col gap-1.5">
              <p className="display-italic text-xl">{featured.title}</p>
              <p className="label text-ash">{featured.meta}</p>
            </div>
          </Link>
        )}
      </div>

      <div data-hero-fade className="wrap flex items-center justify-between pb-[max(20px,env(safe-area-inset-bottom))]">
        <span className="label flex items-center gap-3 text-ash">
          <span className="relative block h-10 w-px overflow-hidden bg-line">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollcue_2.2s_var(--ease-cine)_infinite] bg-bone" />
          </span>
          Desliza
        </span>
        <span className="label hidden text-ash sm:block">Neotradicional · Full color · New school · Blackwork</span>
      </div>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}60%,100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}
