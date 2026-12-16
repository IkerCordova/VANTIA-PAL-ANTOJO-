'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from '@/components/motion/Motion';
import { CareIllustration } from '@/components/site/CareIllustration';
import { Icon } from '@/components/ui/Icon';
import type { EtapaCuidado } from '@/content/guias';
import { cn } from '@/lib/cn';

gsap.registerPlugin(ScrollTrigger);

/**
 * Línea de tiempo vertical de cicatrización. Un riel fijo avanza con el scroll y marca la
 * etapa en curso; cada etapa trae su ilustración, un medidor de avance, instrucciones
 * desplegables (haz / evita) y, si aplica, su señal de alerta.
 */
export function AftercareTimeline({ steps }: { steps: EtapaCuidado[] }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<Set<string>>(() => new Set([steps[0]?.id]));
  const allOpen = open.size === steps.length;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onUpdate: (st) => {
          if (fill.current) fill.current.style.transform = `scaleY(${st.progress})`;
          if (bar.current) bar.current.style.transform = `scaleX(${st.progress})`;
        },
      });
      gsap.utils.toArray<HTMLElement>('[data-care]', el).forEach((s, i) => {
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

  // Abrir o cerrar instrucciones cambia la altura: recalcula los disparadores.
  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 450);
    return () => window.clearTimeout(t);
  }, [open]);

  const toggle = (id: string) =>
    setOpen((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const go = (i: number) => {
    const target = root.current?.querySelectorAll<HTMLElement>('[data-care]')[i];
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 140;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 1.1 });
    else window.scrollTo({ top });
  };

  return (
    <div ref={root} className="relative lg:grid lg:grid-cols-12 lg:gap-10">
      {/* Avance fijo en móvil */}
      <div className="sticky top-[calc(var(--header-h)+6px)] z-20 mb-8 lg:hidden">
        <div className="glass flex items-baseline justify-between gap-4 px-4 py-3">
          <span className="label text-ash">
            Etapa {steps[active].n} de {String(steps.length).padStart(2, '0')}
          </span>
          <span className="label truncate text-bone">{steps[active].periodo}</span>
        </div>
        <span className="block h-px bg-line">
          <span ref={bar} className="pigment-line block h-px origin-left" style={{ transform: 'scaleX(0)' }} />
        </span>
      </div>

      {/* Riel (escritorio) */}
      <aside className="hidden lg:col-span-3 lg:block" aria-label="Avance de la cicatrización">
        <div className="sticky top-32">
          <p className="label mb-8 text-ash">
            Etapa <span className="text-bone">{steps[active].n}</span> de {String(steps.length).padStart(2, '0')}
          </p>
          <div className="relative">
            <span aria-hidden className="absolute top-2 bottom-2 left-[5px] w-px bg-line" />
            <span ref={fill} aria-hidden className="absolute top-2 bottom-2 left-[5px] w-px origin-top" style={{ transform: 'scaleY(0)', background: 'linear-gradient(var(--color-violet), var(--color-magenta), var(--color-orange))' }} />
            <ol className="relative grid gap-6">
              {steps.map((s, i) => (
                <li key={s.id}>
                  <button type="button" onClick={() => go(i)} aria-current={i === active ? 'step' : undefined} className="group flex items-start gap-4 text-left">
                    <span className={cn('mt-1 h-[11px] w-[11px] shrink-0 rounded-full border transition-[background-color,border-color,transform] duration-500', i < active ? 'border-bone bg-bone' : i === active ? 'scale-125 border-bone bg-ink' : 'border-line-2 bg-ink')} />
                    <span>
                      <span className={cn('label block transition-colors duration-500', i === active ? 'text-bone' : 'text-ash group-hover:text-bone-2')}>{s.periodo}</span>
                      <span className={cn('mt-1 block text-sm transition-colors duration-500', i === active ? 'text-bone-2' : 'text-ash/60')}>{s.titulo}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(steps.map((s) => s.id)))} className="label link mt-10 text-ash hover:text-bone">
            {allOpen ? 'Cerrar todas las instrucciones' : 'Abrir todas las instrucciones'}
          </button>
        </div>
      </aside>

      {/* Etapas */}
      <div className="lg:col-span-9">
        {steps.map((s, i) => {
          const isOpen = open.has(s.id);
          const on = i === active;
          return (
            <article key={s.id} id={s.id} data-care aria-labelledby={`${s.id}-t`} className="grid scroll-mt-32 gap-8 border-t border-line py-12 md:grid-cols-[11rem_1fr] md:gap-12 md:py-16">
              <div className={cn('relative aspect-square w-32 transition-opacity duration-700 md:w-full', on ? 'opacity-100' : 'opacity-60')}>
                <CareIllustration stage={i} active={on} className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <p className="label flex items-center gap-4 text-ash">
                  <span className="index text-bone">{s.n}</span>
                  {s.periodo}
                </p>
                <h3 id={`${s.id}-t`} className="display mt-4 text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.95]">
                  {s.titulo}
                </h3>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-bone-2">{s.resumen}</p>

                {/* Avance dentro de la cicatrización */}
                <div className="mt-7 flex items-center gap-4" aria-label={`Etapa ${i + 1} de ${steps.length}`}>
                  <span className="flex gap-1" aria-hidden>
                    {steps.map((x, k) => (
                      <span key={x.id} className={cn('h-[3px] w-7', k <= i ? '' : 'bg-line')} style={k <= i ? { background: 'var(--pigment)', opacity: 0.35 + (0.65 * (k + 1)) / (i + 1) } : undefined} />
                    ))}
                  </span>
                  <span className="label text-ash">
                    {i + 1} / {steps.length}
                  </span>
                </div>

                {s.aviso && (
                  <p className="mt-8 flex gap-4 border-l border-bone py-1 pl-5 text-sm leading-relaxed text-bone">
                    <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
                    <span>
                      <span className="label mb-1 block text-bone">Importante</span>
                      {s.aviso}
                    </span>
                  </p>
                )}

                <button type="button" onClick={() => toggle(s.id)} aria-expanded={isOpen} aria-controls={`${s.id}-i`} className="group mt-8 flex w-full items-center justify-between gap-4 border-y border-line py-4 text-left">
                  <span className="label text-bone">{isOpen ? 'Ocultar instrucciones' : 'Ver instrucciones'}</span>
                  <span className="grid h-8 w-8 place-items-center border border-line transition-colors group-hover:border-bone">
                    <Icon name="plus" size={14} className={cn('transition-transform duration-500', isOpen && 'rotate-45')} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div id={`${s.id}-i`} key="i" initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                      <div className="grid gap-10 pt-8 sm:grid-cols-2">
                        <div>
                          <p className="label mb-4 flex items-center gap-3 text-bone">
                            <Icon name="check" size={14} /> Haz
                          </p>
                          <ul className="border-t border-line">
                            {s.haz.map((x) => (
                              <li key={x} className="border-b border-line py-4 leading-relaxed text-bone-2">
                                {x}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="label mb-4 flex items-center gap-3 text-ash">
                            <Icon name="minus" size={14} /> Evita
                          </p>
                          <ul className="border-t border-line">
                            {s.evita.map((x) => (
                              <li key={x} className="border-b border-line py-4 leading-relaxed text-ash">
                                {x}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
