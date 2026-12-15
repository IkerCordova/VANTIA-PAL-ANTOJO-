'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Img } from '@/components/ui/Img';
import { Icon } from '@/components/ui/Icon';
import type { MediaRef } from '@/lib/types';
import { cn } from '@/lib/cn';

export interface StyleRow {
  slug: string;
  name: string;
  summary: string;
  count: number;
  image: MediaRef | null;
}

/**
 * Índice de estilos: filas tipográficas grandes. En escritorio, al pasar sobre un estilo
 * aparece una pieza real de ese estilo siguiendo al cursor.
 */
export function StyleIndex({ rows }: { rows: StyleRow[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    const p = preview.current;
    if (!el || !p || !window.matchMedia('(pointer: fine)').matches) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
    };
    const loop = () => {
      cx += (x - cx) * 0.12;
      cy += (y - cy) * 0.12;
      p.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    el.addEventListener('pointermove', move);
    raf = requestAnimationFrame(loop);
    return () => {
      el.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <ul ref={list} className="relative border-t border-line" onPointerLeave={() => setHover(null)}>
      <div
        ref={preview}
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-0 left-0 z-10 hidden w-[19vw] max-w-[300px] transition-opacity duration-500 lg:block',
          hover != null && rows[hover]?.image ? 'opacity-100' : 'opacity-0',
        )}
      >
        {rows.map((r, i) =>
          r.image ? (
            <div key={r.slug} className={cn('absolute inset-x-0 top-0 transition-[clip-path] duration-700 ease-[var(--ease-luxe)]', hover === i ? '[clip-path:inset(0)]' : '[clip-path:inset(0_0_100%_0)]')}>
              <div className="relative aspect-[4/5]">
                <Img media={r.image} sizes="300px" fill />
              </div>
            </div>
          ) : null,
        )}
      </div>
      {rows.map((r, i) => (
        <li key={r.slug} className="border-b border-line" onPointerEnter={() => setHover(i)}>
          <Link
            href={`/estilos?estilo=${r.slug}`}
            className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 py-6 md:grid-cols-[3rem_1fr_1fr_auto] md:py-8"
          >
            <span className="label text-ash">{String(i + 1).padStart(2, '0')}</span>
            <span className={cn('display text-[clamp(2.2rem,6vw,5.5rem)] transition-[color,transform] duration-700 ease-[var(--ease-luxe)] group-hover:translate-x-3', hover != null && hover !== i ? 'text-bone/30' : 'text-bone')}>
              {r.name}
            </span>
            <span className="col-span-3 col-start-2 max-w-md text-sm text-ash md:col-span-1 md:col-start-3 md:row-start-1">{r.summary}</span>
            <span className="label row-start-1 flex items-center gap-3 text-ash md:col-start-4">
              <span className="hidden sm:inline">{r.count ? `${r.count} ${r.count === 1 ? 'pieza' : 'piezas'}` : 'Explorar'}</span>
              <Icon name="arrowUpRight" size={16} className="transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
