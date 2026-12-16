'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/cn';
import type { MediaRef } from '@/lib/types';

export interface ArtistRow {
  slug: string;
  name: string;
  artisticName: string;
  specialty: string;
  styles: string;
  works: number;
  locations: string;
  portrait: MediaRef | null;
  /** Obra para el fondo cuando el artista no tiene retrato. */
  backdrop: MediaRef | null;
}

const EASE = [0.76, 0, 0.24, 1] as const;

/**
 * Directorio de artistas como un escenario: el fondo cambia al artista que se señala, su
 * nombre gana peso y aparece su especialidad. En táctil cada fila muestra su retrato.
 */
export function ArtistIndex({ artists }: { artists: ArtistRow[] }) {
  const [active, setActive] = useState(artists[0]?.slug ?? null);
  const current = artists.find((a) => a.slug === active) ?? artists[0];
  const bg = current?.portrait ?? current?.backdrop ?? null;

  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden" aria-label="Artistas">
      <div aria-hidden className="absolute inset-0 -z-10">
        <AnimatePresence initial={false}>
          {bg && (
            <motion.div
              key={current.slug}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: EASE }}
            >
              <Img media={bg} fill priority sizes="100vw" imgClassName="opacity-45 grayscale-[.4]" />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-ink)_8%,color-mix(in_oklab,var(--color-ink)_70%,transparent)_50%,color-mix(in_oklab,var(--color-ink)_35%,transparent))]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="wrap flex min-h-[100svh] flex-col justify-end pt-[calc(var(--header-h)+80px)] pb-16 md:pb-24">
        <p className="label intro-rise mb-10 text-ash">{artists.length > 1 ? `${artists.length} artistas` : 'El artista del estudio'}</p>
        <ul className="border-t border-line">
          {artists.map((a, i) => {
            const on = a.slug === current?.slug;
            const thumb = a.portrait ?? a.backdrop;
            return (
              <li key={a.slug} className="border-b border-line">
                <Link
                  href={`/artistas/${a.slug}`}
                  data-cursor="Ver perfil"
                  onMouseEnter={() => setActive(a.slug)}
                  onFocus={() => setActive(a.slug)}
                  className="group grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-4 py-6 md:grid-cols-[3rem_1fr_auto] md:gap-x-8 md:py-9"
                >
                  <span className="index hidden text-ash md:block">{String(i + 1).padStart(2, '0')}</span>
                  {thumb && (
                    <span className="relative block h-16 w-16 overflow-hidden md:hidden">
                      <Img media={thumb} fill sizes="64px" />
                    </span>
                  )}
                  <span className="flex flex-col">
                    <span className={cn('display weight-shift text-[clamp(2.4rem,9vw,9rem)] leading-[0.92] transition-colors duration-700', on ? 'text-bone' : 'text-bone/55')}>{a.name}</span>
                    <span className="display-italic mt-1 text-[clamp(1.4rem,3vw,2.6rem)] text-bone-2">{a.artisticName}</span>
                  </span>
                  <span className="col-span-2 flex flex-col gap-3 md:col-span-1 md:items-end md:text-right">
                    <span
                      className={cn(
                        'label max-w-xs text-bone-2 transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100',
                        on && 'md:translate-y-0 md:opacity-100',
                      )}
                    >
                      {a.specialty}
                    </span>
                    <span className="label text-ash">
                      {a.works} {a.works === 1 ? 'obra' : 'obras'} · {a.locations}
                    </span>
                    <span className="label inline-flex items-center gap-3 text-bone">
                      Ver perfil <ArrowSwap size={14} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {current && <p className="label mt-8 text-ash">Estilos · {current.styles}</p>}
      </div>
    </section>
  );
}
