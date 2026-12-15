'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/cn';
import type { ColorMode, MediaRef } from '@/lib/types';

export interface GalleryItem {
  slug: string;
  title: string;
  meta: string;
  image: MediaRef;
  styleSlugs: string[];
  artistSlug: string;
  color: ColorMode | null;
}

export interface FilterOption {
  value: string;
  label: string;
}

/** Reparte las piezas en columnas equilibrando la altura (por proporción de cada foto). */
function distribute(items: GalleryItem[], cols: number) {
  const columns: GalleryItem[][] = Array.from({ length: cols }, () => []);
  const heights = new Array(cols).fill(0);
  for (const it of items) {
    const i = heights.indexOf(Math.min(...heights));
    columns[i].push(it);
    heights[i] += it.image.height / it.image.width;
  }
  return columns;
}

function Chips({ name, label, options, value, onChange }: { name: string; label: string; options: FilterOption[]; value: string | null; onChange: (v: string | null) => void }) {
  if (options.length < 2) return null;
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="label mb-3 w-full text-ash">{label}</legend>
      {[{ value: '', label: 'Todos' }, ...options].map((o) => {
        const active = (value ?? '') === o.value;
        return (
          <button
            key={`${name}-${o.value}`}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value || null)}
            className={cn('label border px-3.5 py-2.5 transition-colors duration-500', active ? 'border-bone bg-bone text-ink' : 'border-line text-bone-2 hover:border-line-2 hover:text-bone')}
          >
            {o.label}
          </button>
        );
      })}
    </fieldset>
  );
}

type GalleryProps = { items: GalleryItem[]; styles: FilterOption[]; artists: FilterOption[]; colors: FilterOption[] };

/**
 * La página es estática: en el servidor se pinta la galería completa (sin filtros) y en el
 * navegador la versión que lee los filtros de la URL la reemplaza con el mismo diseño,
 * así no hay salto de contenido (CLS) al hidratar.
 */
export function Gallery(props: GalleryProps) {
  return (
    <Suspense fallback={<GalleryView {...props} filters={{ estilo: null, artista: null, color: null }} />}>
      <GalleryWithParams {...props} />
    </Suspense>
  );
}

function GalleryWithParams(props: GalleryProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (key: string, v: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (v) next.set(key, v);
    else next.delete(key);
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  return <GalleryView {...props} filters={{ estilo: params.get('estilo'), artista: params.get('artista'), color: params.get('color') }} onSet={set} onClear={() => router.replace(pathname, { scroll: false })} />;
}

function GalleryView({
  items,
  styles,
  artists,
  colors,
  filters: { estilo, artista, color },
  onSet,
  onClear,
}: GalleryProps & { filters: { estilo: string | null; artista: string | null; color: string | null }; onSet?: (key: string, v: string | null) => void; onClear?: () => void }) {
  const set = (key: string, v: string | null) => onSet?.(key, v);

  const filtered = useMemo(
    () => items.filter((it) => (!estilo || it.styleSlugs.includes(estilo)) && (!artista || it.artistSlug === artista) && (!color || it.color === color)),
    [items, estilo, artista, color],
  );
  const two = useMemo(() => distribute(filtered, 2), [filtered]);
  const three = useMemo(() => distribute(filtered, 3), [filtered]);

  const card = (it: GalleryItem, colIndex: number, i: number) => (
    <motion.li
      key={it.slug}
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 6) * 0.05 }}
    >
      <Link href={`/portafolio/${it.slug}`} scroll={false} data-cursor="ver" className="group block">
        <div className="relative overflow-hidden" style={{ aspectRatio: `${it.image.width} / ${it.image.height}` }}>
          <Img
            media={it.image}
            fill
            sizes={colIndex >= 0 ? '(min-width: 1024px) 31vw, 48vw' : '48vw'}
            imgClassName="transition-[transform,filter] duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100 [@media(hover:none)]:opacity-100" />
          <div className="absolute inset-x-0 bottom-0 translate-y-3 p-4 opacity-0 transition-[transform,opacity] duration-700 ease-[var(--ease-luxe)] group-hover:translate-y-0 group-hover:opacity-100 md:p-6 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
            <p className="display-italic text-xl md:text-3xl">{it.title}</p>
            <p className="label mt-1.5 hidden text-bone-2 sm:block">{it.meta}</p>
          </div>
        </div>
      </Link>
    </motion.li>
  );

  return (
    <div>
      <div className="mb-14 grid gap-8 border-y border-line py-8 md:grid-cols-3">
        <Chips name="estilo" label="Estilo" options={styles} value={estilo} onChange={(v) => set('estilo', v)} />
        <Chips name="artista" label="Artista" options={artists} value={artista} onChange={(v) => set('artista', v)} />
        <Chips name="color" label="Color" options={colors} value={color} onChange={(v) => set('color', v)} />
      </div>

      <p className="label mb-8 text-ash" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? 'pieza' : 'piezas'}
      </p>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-line px-6 py-20 text-center">
          <p className="display-italic text-3xl">Aún no hay piezas publicadas con estos filtros.</p>
          <p className="mt-4 text-ash">Prueba otra combinación o cuéntanos tu idea en el cotizador.</p>
          <div className="mt-8 flex justify-center gap-3">
            <button type="button" className="btn btn-line" onClick={() => onClear?.()}>
              Quitar filtros
            </button>
            <Link href="/cotizar" className="btn btn-solid">
              Cotizar
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            {two.map((col, c) => (
              <ul key={c} className={cn('flex flex-col gap-3', c === 1 && 'pt-16')}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {col.map((it, i) => card(it, -1, i))}
                </AnimatePresence>
              </ul>
            ))}
          </div>
          <div className="hidden grid-cols-3 gap-6 lg:grid xl:gap-8">
            {three.map((col, c) => (
              <ul key={c} className={cn('flex flex-col gap-6 xl:gap-8', c === 1 && 'pt-28', c === 2 && 'pt-10')}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {col.map((it, i) => card(it, c, i))}
                </AnimatePresence>
              </ul>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
