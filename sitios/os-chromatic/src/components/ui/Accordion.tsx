'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/cn';

export interface AccordionItem {
  id: string;
  title: string;
  body: React.ReactNode;
}

/** Acordeón accesible (botón con aria-expanded + región), altura animada. */
export function Accordion({ items, defaultOpen }: { items: AccordionItem[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const base = useId();
  return (
    <ul className="border-t border-line">
      {items.map((item, i) => {
        const isOpen = open === item.id;
        const btn = `${base}-b-${i}`;
        const panel = `${base}-p-${i}`;
        return (
          <li key={item.id} className="border-b border-line">
            <h3>
              <button
                id={btn}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="group flex w-full items-start justify-between gap-6 py-6 text-left md:py-7"
              >
                <span className={cn('text-xl leading-snug transition-colors md:text-2xl', isOpen ? 'text-bone' : 'text-bone-2 group-hover:text-bone')}>{item.title}</span>
                <span aria-hidden className="relative mt-2 block h-3 w-3 shrink-0">
                  <span className="absolute top-1/2 left-0 h-px w-full bg-bone" />
                  <span className={cn('absolute top-1/2 left-0 h-px w-full bg-bone transition-transform duration-500 ease-[var(--ease-luxe)]', isOpen ? 'rotate-0' : 'rotate-90')} />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panel}
                  role="region"
                  aria-labelledby={btn}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="max-w-3xl pb-8 leading-relaxed text-bone-2">{item.body}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
