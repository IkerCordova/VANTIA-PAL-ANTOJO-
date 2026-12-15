'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/cn';
import type { PasoCuidado } from '@/content/guias';

/** Guía de cuidados por etapas: una línea de tiempo que se recorre con toques o flechas. */
export function AftercareTimeline({ steps }: { steps: PasoCuidado[] }) {
  const [i, setI] = useState(0);
  const step = steps[i];
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <div role="tablist" aria-label="Etapas de cicatrización" className="relative flex flex-col">
          <span aria-hidden className="absolute top-0 bottom-0 left-[7px] w-px bg-line" />
          <motion.span aria-hidden className="absolute top-0 left-[7px] w-px origin-top bg-bone" animate={{ height: `${((i + 1) / steps.length) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
          {steps.map((s, k) => (
            <button
              key={s.id}
              role="tab"
              type="button"
              id={`etapa-${s.id}`}
              aria-selected={k === i}
              aria-controls="etapa-panel"
              tabIndex={k === i ? 0 : -1}
              onClick={() => setI(k)}
              onKeyDown={(e) => {
                const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const n = (k + d + steps.length) % steps.length;
                setI(n);
                document.getElementById(`etapa-${steps[n].id}`)?.focus();
              }}
              className="relative flex items-start gap-6 py-5 text-left"
            >
              <span className={cn('relative z-10 mt-1.5 h-[15px] w-[15px] shrink-0 border transition-colors duration-500', k <= i ? 'border-bone bg-bone' : 'border-line-2 bg-ink')} />
              <span>
                <span className="label block text-ash">{s.periodo}</span>
                <span className={cn('display mt-1 block text-3xl transition-colors duration-500', k === i ? 'text-bone' : 'text-bone/40')}>{s.titulo}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div id="etapa-panel" role="tabpanel" aria-labelledby={`etapa-${step.id}`} className="lg:col-span-7 lg:col-start-6">
        <AnimatePresence mode="wait">
          <motion.div key={step.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <p className="display text-[clamp(5rem,12vw,10rem)] leading-none text-ink-3">{step.etapa}</p>
            <h3 className="display-italic -mt-6 text-4xl md:text-5xl">{step.titulo}</h3>
            <ul className="mt-10 border-t border-line">
              {step.puntos.map((p) => (
                <li key={p} className="flex gap-5 border-b border-line py-5 text-lg leading-relaxed text-bone-2">
                  <span aria-hidden className="mt-3 h-px w-5 shrink-0 bg-ash" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex gap-3">
              <button type="button" className="btn btn-line" disabled={i === 0} onClick={() => setI(i - 1)}>
                Anterior
              </button>
              <button type="button" className="btn btn-solid" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>
                Siguiente etapa
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
