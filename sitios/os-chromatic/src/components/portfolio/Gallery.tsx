'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/cn';
import type { ColorMode, MediaRef } from '@/lib/types';

export interface GalleryItem {
  slug: string;
  title: string;
  meta: string;
  artist: string;
  description?: string | null;
  image: MediaRef;
  styleSlugs: string[];
  artistSlug: string;
  color: ColorMode | null;
}

export interface FilterOption {
  value: string;
  label: string;
}

type View = 'mosaico' | 'secuencia';
type Filters = { estilo: string | null; artista: string | null; color: string | null; vista: View };
type GalleryProps = { items: GalleryItem[]; styles: FilterOption[]; artists: FilterOption[]; colors: FilterOption[]; id?: string };

const EASE = [0.22, 1, 0.36, 1] as const;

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

/** Grupo de filtros: el fondo del activo se desliza entre opciones (no salta). */
function Chips({ id, name, label, options, value, onChange, all = 'Todos' }: { id: string; name: string; label: string; options: FilterOption[]; value: string | null; onChange: (v: string | null) => void; all?: string }) {
  if (options.length < 1) return null;
  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="label mb-3 w-full text-ash">{label}</legend>
      {[{ value: '', label: all }, ...options].map((o) => {
        const active = (value ?? '') === o.value;
        return (
          <button
            key={`${name}-${o.value}`}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value || null)}
            className={cn('label relative isolate px-3.5 py-2.5 transition-colors duration-500', active ? 'text-ink' : 'text-bone-2 hover:text-bone')}
          >
            {active && <motion.span layoutId={`${id}-${name}-pill`} className="absolute inset-0 -z-10 rounded-[2px] bg-bone" transition={{ duration: 0.6, ease: EASE }} />}
            <span className={cn('absolute inset-0 -z-20 rounded-[2px] border', active ? 'border-transparent' : 'border-line')} aria-hidden />
            {o.label}
          </button>
        );
      })}
    </fieldset>
  );
}

/**
 * La página es estática: en el servidor se pinta la galería completa (sin filtros) y en el
 * navegador la versión que lee los filtros de la URL la reemplaza con el mismo diseño,
 * así no hay salto de contenido (CLS) al hidratar.
 */
export function Gallery(props: GalleryProps) {
  return (
    <Suspense fallback={<GalleryView {...props} filters={{ estilo: null, artista: null, color: null, vista: 'mosaico' }} />}>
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
  const vista: View = params.get('vista') === 'secuencia' ? 'secuencia' : 'mosaico';
  return (
    <GalleryView
      {...props}
      filters={{ estilo: params.get('estilo'), artista: params.get('artista'), color: params.get('color'), vista }}
      onSet={set}
      onClear={() => router.replace(vista === 'secuencia' ? `${pathname}?vista=secuencia` : pathname, { scroll: false })}
    />
  );
}

function Card({ it, sizes, i }: { it: GalleryItem; sizes: string; i: number }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 40, clipPath: 'inset(12% 0% 0% 0%)' }}
      animate={{ opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.35 } }}
      transition={{ duration: 0.9, ease: EASE, delay: Math.min(i, 6) * 0.05 }}
    >
      <Link href={`/portafolio/${it.slug}`} scroll={false} data-cursor="ver" className="group block">
        <div className="relative overflow-hidden" style={{ aspectRatio: `${it.image.width} / ${it.image.height}` }}>
          <Img media={it.image} fill sizes={sizes} imgClassName="transition-[transform,filter] duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.06] group-hover:brightness-[.72]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100" />
          <div className="absolute inset-x-0 bottom-0 flex translate-y-4 flex-col gap-2 p-4 opacity-0 transition-[transform,opacity] duration-700 ease-[var(--ease-luxe)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 md:p-6 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
            <p className="label hidden text-bone-2 sm:block">{it.artist}</p>
            <p className="display-italic text-xl md:text-3xl">{it.title}</p>
            <p className="label hidden text-bone-2 sm:block">{it.meta}</p>
          </div>
        </div>
      </Link>
    </motion.li>
  );
}

function Sequence({ items }: { items: GalleryItem[] }) {
  return (
    <ol className="flex flex-col gap-24 md:gap-36">
      <AnimatePresence mode="popLayout" initial={false}>
        {items.map((it, i) => (
          <motion.li
            key={it.slug}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.6 }}
            className={cn('grid items-end gap-6 md:grid-cols-12 md:gap-8', i % 2 && 'md:[direction:rtl]')}
          >
            <motion.div
              className="md:col-span-7 md:[direction:ltr]"
              initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
              whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }}
              viewport={{ once: true, margin: '-10% 0px' }}
              transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
            >
              <Link href={`/portafolio/${it.slug}`} scroll={false} data-cursor="ver" className="group block">
                <div className="relative overflow-hidden" style={{ aspectRatio: `${it.image.width} / ${it.image.height}` }}>
                  <Img media={it.image} fill sizes="(min-width: 768px) 56vw, 100vw" imgClassName="transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]" />
                </div>
              </Link>
            </motion.div>
            <motion.div
              className="md:col-span-4 md:[direction:ltr] md:pb-6"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-10% 0px' }}
              transition={{ duration: 1.1, ease: EASE, delay: 0.25 }}
            >
              <p className="display text-[clamp(4rem,9vw,8rem)] leading-none text-bone/15" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </p>
              <h3 className="display-italic mt-2 text-4xl md:text-5xl">{it.title}</h3>
              <p className="label mt-4 text-ash">
                {it.artist} · {it.meta}
              </p>
              {it.description && <p className="mt-5 line-clamp-4 leading-relaxed text-bone-2">{it.description}</p>}
              <Link href={`/portafolio/${it.slug}`} scroll={false} className="label link mt-6 inline-flex items-center gap-3">
                Ver obra <ArrowSwap size={14} />
              </Link>
            </motion.div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}

function GalleryView({
  id = 'galeria',
  items,
  styles,
  artists,
  colors,
  filters: { estilo, artista, color, vista },
  onSet,
  onClear,
}: GalleryProps & { filters: Filters; onSet?: (key: string, v: string | null) => void; onClear?: () => void }) {
  const set = (key: string, v: string | null) => onSet?.(key, v);
  const filtered = useMemo(
    () => items.filter((it) => (!estilo || it.styleSlugs.includes(estilo)) && (!artista || it.artistSlug === artista) && (!color || it.color === color)),
    [items, estilo, artista, color],
  );
  const two = useMemo(() => distribute(filtered, 2), [filtered]);
  const three = useMemo(() => distribute(filtered, 3), [filtered]);
  const any = Boolean(estilo || artista || color);

  return (
    <div>
      <LayoutGroup id={id}>
        <div className="sticky top-[calc(var(--header-h)-4px)] z-30 -mx-[var(--gutter)] mb-12 border-y border-line bg-ink/85 px-[var(--gutter)] py-5 backdrop-blur-xl md:py-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="no-scrollbar -mx-[var(--gutter)] flex gap-8 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
              <div className="shrink-0">
                <Chips id={id} name="estilo" label="Estilo" options={styles} value={estilo} onChange={(v) => set('estilo', v)} />
              </div>
              <div className="shrink-0">
                <Chips id={id} name="color" label="Color" all="Todo" options={colors} value={color} onChange={(v) => set('color', v)} />
              </div>
              {artists.length > 0 && (
                <div className="shrink-0">
                  <Chips id={id} name="artista" label="Artista" options={artists} value={artista} onChange={(v) => set('artista', v)} />
                </div>
              )}
            </div>
            <div className="flex items-end justify-between gap-6 lg:flex-col lg:items-end">
              <p className="label text-ash" aria-live="polite">
                {filtered.length} {filtered.length === 1 ? 'pieza' : 'piezas'}
                {any && (
                  <button type="button" onClick={() => onClear?.()} className="link ml-4 text-bone-2 hover:text-bone">
                    Quitar filtros
                  </button>
                )}
              </p>
              <div role="group" aria-label="Vista" className="flex gap-1.5">
                {(['mosaico', 'secuencia'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={vista === v}
                    onClick={() => set('vista', v === 'mosaico' ? null : v)}
                    className={cn('label relative isolate px-3 py-2 transition-colors duration-500', vista === v ? 'text-bone' : 'text-ash hover:text-bone')}
                  >
                    {vista === v && <motion.span layoutId={`${id}-vista`} className="absolute inset-x-2 bottom-0 -z-10 h-px bg-bone" transition={{ duration: 0.5, ease: EASE }} />}
                    {v === 'mosaico' ? 'Mosaico' : 'Secuencia'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </LayoutGroup>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-line px-6 py-20 text-center">
          <p className="display-italic text-3xl">Aún no hay piezas publicadas con estos filtros.</p>
          <p className="mt-4 text-ash">Prueba otra combinación o cuéntanos tu idea: el estudio la dibuja a la medida.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" className="btn btn-line" onClick={() => onClear?.()}>
              Quitar filtros
            </button>
            <Link href="/cotizar" className="btn btn-solid">
              Diseñar mi tatuaje
            </Link>
          </div>
        </div>
      ) : vista === 'secuencia' ? (
        <Sequence items={filtered} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            {two.map((col, c) => (
              <ul key={c} className={cn('flex flex-col gap-3', c === 1 && 'pt-16')}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {col.map((it, i) => (
                    <Card key={it.slug} it={it} i={i} sizes="48vw" />
                  ))}
                </AnimatePresence>
              </ul>
            ))}
          </div>
          <div className="hidden grid-cols-3 gap-6 lg:grid xl:gap-10">
            {three.map((col, c) => (
              <ul key={c} className={cn('flex flex-col gap-6 xl:gap-10', c === 1 && 'pt-32', c === 2 && 'pt-12')}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {col.map((it, i) => (
                    <Card key={it.slug} it={it} i={i} sizes="(min-width: 1024px) 31vw, 48vw" />
                  ))}
                </AnimatePresence>
              </ul>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
