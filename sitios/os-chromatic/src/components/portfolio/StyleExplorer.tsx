'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/cn';
import type { MediaRef } from '@/lib/types';

export interface ExplorerStyle {
  slug: string;
  id: string;
  name: string;
  summary: string;
  description: string;
  characteristics: string[];
  detail: number;
  artists: { slug: string; name: string }[];
  works: { slug: string; title: string; image: MediaRef }[];
}

const DETAIL = ['Bajo', 'Moderado', 'Medio', 'Alto', 'Muy alto'];

/** Igual que la galería: el servidor pinta el primer estilo y el navegador aplica ?estilo= sin salto. */
export function StyleExplorer({ styles }: { styles: ExplorerStyle[] }) {
  return (
    <Suspense fallback={<ExplorerView styles={styles} selected={null} />}>
      <ExplorerWithParams styles={styles} />
    </Suspense>
  );
}

function ExplorerWithParams({ styles }: { styles: ExplorerStyle[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return <ExplorerView styles={styles} selected={params.get('estilo')} onSelect={(slug) => router.replace(`${pathname}?estilo=${slug}`, { scroll: false })} />;
}

function ExplorerView({ styles, selected, onSelect }: { styles: ExplorerStyle[]; selected: string | null; onSelect?: (slug: string) => void }) {
  const current = styles.find((s) => s.slug === selected) ?? styles[0];
  if (!current) return null;
  const cover = current.works[0]?.image ?? null;
  const select = (slug: string) => onSelect?.(slug);

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div role="tablist" aria-label="Estilos" aria-orientation="vertical" className="-mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-2 [scrollbar-width:none] lg:col-span-4 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:border-line lg:px-0">
        {styles.map((s, i) => {
          const active = s.slug === current.slug;
          return (
            <button
              key={s.slug}
              role="tab"
              id={`tab-${s.slug}`}
              aria-selected={active}
              aria-controls="panel-estilo"
              type="button"
              onClick={() => select(s.slug)}
              onKeyDown={(e) => {
                const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
                if (!dir) return;
                e.preventDefault();
                const next = styles[(i + dir + styles.length) % styles.length];
                select(next.slug);
                document.getElementById(`tab-${next.slug}`)?.focus();
              }}
              tabIndex={active ? 0 : -1}
              className={cn(
                'group flex shrink-0 items-baseline gap-4 border px-4 py-3 text-left transition-colors duration-500 lg:border-0 lg:border-b lg:border-line lg:px-0 lg:py-6',
                active ? 'border-bone text-bone' : 'border-line text-bone/45 hover:text-bone',
              )}
            >
              <span className="label hidden text-ash lg:inline">{String(i + 1).padStart(2, '0')}</span>
              <span className="display whitespace-nowrap text-2xl lg:text-5xl">{s.name}</span>
              <span aria-hidden className={cn('ml-auto hidden transition-transform duration-500 lg:block', active ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0')}>
                <Icon name="arrow" size={18} />
              </span>
            </button>
          );
        })}
      </div>

      <div id="panel-estilo" role="tabpanel" aria-labelledby={`tab-${current.slug}`} className="lg:col-span-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.slug}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-10 md:grid-cols-2"
          >
            <div>
              {cover ? (
                <motion.div
                  className="relative aspect-[4/5] overflow-hidden"
                  initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                  transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
                >
                  <Img media={cover} fill sizes="(min-width: 1024px) 30vw, 100vw" />
                </motion.div>
              ) : (
                <div className="flex aspect-[4/5] flex-col justify-between border border-line p-6">
                  <span className="label text-ash">Sin piezas publicadas todavía</span>
                  <span className="display-italic text-5xl text-bone-2">{current.name}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <p className="display-italic text-3xl leading-tight">{current.summary}</p>
              <p className="mt-6 leading-relaxed text-bone-2">{current.description}</p>

              <h3 className="label mt-10 mb-4 text-ash">Características</h3>
              <ul className="border-t border-line">
                {current.characteristics.map((c) => (
                  <li key={c} className="border-b border-line py-3 text-bone-2">
                    {c}
                  </li>
                ))}
              </ul>

              <h3 className="label mt-10 mb-4 text-ash">Nivel de detalle</h3>
              <div className="flex items-center gap-4">
                <div className="flex gap-1.5" aria-hidden>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={cn('h-6 w-2', n <= current.detail ? 'bg-bone' : 'bg-ink-3')} />
                  ))}
                </div>
                <span className="text-bone-2">
                  {DETAIL[current.detail - 1]} <span className="sr-only">({current.detail} de 5)</span>
                </span>
              </div>

              {current.artists.length > 0 && (
                <>
                  <h3 className="label mt-10 mb-4 text-ash">Artistas especializados</h3>
                  <ul className="flex flex-wrap gap-x-6 gap-y-2">
                    {current.artists.map((a) => (
                      <li key={a.slug}>
                        <Link href={`/artistas/${a.slug}`} className="link text-lg">
                          {a.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <Link href={`/cotizar?estilo=${current.slug}`} className="btn btn-solid mt-10 self-start">
                Cotizar en {current.name} <Icon name="arrow" size={16} />
              </Link>
            </div>

            {current.works.length > 0 && (
              <div className="md:col-span-2">
                <h3 className="label mb-6 border-t border-line pt-8 text-ash">Trabajos relacionados</h3>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5">
                  {current.works.map((w) => (
                    <li key={w.slug}>
                      <Link href={`/portafolio/${w.slug}`} scroll={false} data-cursor="ver" className="group block">
                        <div className="relative aspect-square overflow-hidden">
                          <Img media={w.image} fill sizes="(min-width: 1024px) 18vw, 48vw" imgClassName="transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-105" />
                        </div>
                        <p className="display-italic mt-3 text-lg">{w.title}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/portafolio?estilo=${current.slug}`} className="label link mt-6 inline-flex items-center gap-2">
                  Ver en el portafolio <Icon name="arrow" size={14} />
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
