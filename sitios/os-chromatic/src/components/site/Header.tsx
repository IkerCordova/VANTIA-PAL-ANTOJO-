'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getLenis } from '@/components/motion/Motion';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/cn';
import type { MediaRef } from '@/lib/types';
import { SoundToggle } from './SoundToggle';

export interface NavItem {
  href: string;
  label: string;
  /** Imagen representativa que aparece junto al elemento en el menú. */
  image?: MediaRef | null;
  /** Texto breve bajo el elemento en el menú. */
  note?: string;
  /** También aparece en la barra (pantallas anchas). */
  inline?: boolean;
}

const EASE_CINE = [0.76, 0, 0.24, 1] as const;
const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

/**
 * Navegación flotante: una barra de vidrio oscuro separada del borde. Al bajar, la barra se
 * compacta (quedan la marca, la reserva y el menú: la marca nunca desaparece); al subir,
 * vuelven los enlaces. El menú abre una pantalla completa con tipografía grande, imagen por
 * sección y la sección activa marcada. En táctil se cierra también deslizando hacia abajo.
 */
export function Header({
  brand,
  nav,
  secondary,
  socials,
  whatsappHref,
  locations,
}: {
  brand: string;
  nav: NavItem[];
  secondary: NavItem[];
  socials: { label: string; href: string }[];
  whatsappHref: string | null;
  locations: string[];
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 30);
      if (y > 320 && y > last + 6) setCompact(true);
      else if (y < last - 6 || y < 200) setCompact(false);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const lenis = getLenis();
    const html = document.documentElement;
    if (!open) {
      lenis?.start();
      html.style.overflow = '';
      return;
    }
    lenis?.stop();
    html.style.overflow = 'hidden';
    const current = nav.find((n) => isActive(n.href)) ?? nav[0];
    setPreview(current?.href ?? null);
    // Foco al primer enlace y trampa de foco dentro del menú.
    const focusTimer = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('a[href]')?.focus(), 450);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtn.current?.focus();
      }
      if (e.key !== 'Tab' || !panel.current) return;
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).concat(menuBtn.current ? [menuBtn.current] : []);
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1]?.focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      lenis?.start();
      html.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Deslizar hacia abajo cierra el menú en táctil.
  useEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    let y0 = 0;
    let atTop = true;
    const start = (e: TouchEvent) => {
      y0 = e.touches[0]?.clientY ?? 0;
      atTop = el.scrollTop <= 0;
    };
    const end = (e: TouchEvent) => {
      const dy = (e.changedTouches[0]?.clientY ?? 0) - y0;
      if (atTop && dy > 110) setOpen(false);
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchend', end, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchend', end);
    };
  }, [open]);

  function isActive(href: string) {
    return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  }

  const toggle = () => {
    const b = menuBtn.current?.getBoundingClientRect();
    if (b) setOrigin({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
    setOpen((v) => !v);
  };

  const inline = nav.filter((n) => n.inline);
  const previewItem = nav.find((n) => n.href === preview) ?? null;

  return (
    <>
      <a href="#contenido" className="label sr-only z-[120] bg-bone px-4 py-3 text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[70]">
        <div className="wrap pt-[max(10px,env(safe-area-inset-top))] md:pt-3.5">
          <div
            className={cn(
              'pointer-events-auto flex h-[56px] items-center justify-between gap-4 rounded-[3px] border pr-1.5 pl-4 transition-[background-color,border-color,backdrop-filter] duration-700 ease-[var(--ease-luxe)] md:h-[60px] md:pl-5',
              (scrolled && !open) ? 'glass' : 'border-transparent bg-transparent',
            )}
          >
            <Link href="/" className="relative flex items-baseline gap-2" aria-label={`${brand}, inicio`} aria-current={pathname === '/' ? 'page' : undefined}>
              <span className="display-italic text-[26px] leading-none">Os</span>
              <span className="label text-[10.5px] tracking-[0.34em] text-bone">Chromatic</span>
            </Link>

            <nav aria-label="Principal" className={cn('hidden transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] xl:block', compact && !open ? 'pointer-events-none -translate-y-2 opacity-0' : 'opacity-100')}>
              <ul className="flex items-center gap-7">
                {inline.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn('label link relative py-1 transition-colors', active ? 'text-bone' : 'text-bone-2 hover:text-bone')}
                      >
                        {item.label}
                        {active && <span aria-hidden className="absolute -bottom-2.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--color-magenta)]" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="flex items-center gap-1.5 md:gap-3">
              <SoundToggle className="hidden px-2 2xl:flex" />
              <Link
                href="/reservar"
                data-magnetic="0.2"
                aria-current={isActive('/reservar') ? 'page' : undefined}
                className="btn btn-solid min-h-[42px] px-4 text-[11px] md:px-5"
              >
                <span data-magnetic-inner className="flex items-center gap-2.5">
                  <span className="sm:hidden">Reservar</span>
                  <span className="hidden sm:inline">Reserva tu sesión</span>
                  <span className="hidden md:inline-flex">
                    <ArrowSwap size={14} />
                  </span>
                </span>
              </Link>
              <button
                ref={menuBtn}
                type="button"
                className="group flex h-[42px] items-center gap-3 px-3"
                aria-expanded={open}
                aria-controls="menu-principal"
                aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
                onClick={toggle}
              >
                <span aria-hidden className="label hidden text-bone md:inline">
                  {open ? 'Cerrar' : 'Menú'}
                </span>
                <span aria-hidden className="relative block h-3 w-7">
                  <span className={cn('absolute right-0 h-px bg-bone transition-all duration-500 ease-[var(--ease-luxe)]', open ? 'top-1.5 w-full rotate-45' : 'top-0 w-full')} />
                  <span className={cn('absolute right-0 h-px bg-bone transition-all duration-500 ease-[var(--ease-luxe)]', open ? 'top-1.5 w-full -rotate-45' : 'top-3 w-4/6 group-hover:w-full')} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id="menu-principal"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-ink"
            initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
            animate={{ clipPath: `circle(150vmax at ${origin.x}px ${origin.y}px)` }}
            exit={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`, transition: { duration: 0.7, ease: EASE_CINE } }}
            transition={{ duration: 0.95, ease: EASE_CINE }}
            data-lenis-prevent
          >
            {/* Luz de pigmento tenue detrás del menú */}
            <div aria-hidden className="pointer-events-none fixed inset-0 opacity-40 [background:radial-gradient(50%_60%_at_85%_20%,rgba(106,47,224,.28),transparent_70%),radial-gradient(40%_50%_at_10%_90%,rgba(212,32,122,.18),transparent_70%)]" />
            <div className="wrap relative grid min-h-full gap-10 pt-[calc(var(--header-h)+28px)] pb-[max(28px,env(safe-area-inset-bottom))] lg:grid-cols-12 lg:gap-8">
              <nav aria-label="Menú" className="flex flex-col justify-center lg:col-span-7">
                <ul className="flex flex-col" onMouseLeave={() => setPreview(nav.find((n) => isActive(n.href))?.href ?? nav[0]?.href ?? null)}>
                  {nav.map((item, i) => {
                    const active = isActive(item.href);
                    return (
                      <li key={item.href} className="overflow-hidden border-b border-line first:border-t">
                        <motion.div
                          initial={{ y: '105%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '105%', transition: { duration: 0.4, ease: EASE_CINE } }}
                          transition={{ duration: 1, delay: 0.25 + i * 0.06, ease: EASE_LUXE }}
                        >
                          <Link
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            onMouseEnter={() => setPreview(item.href)}
                            onFocus={() => setPreview(item.href)}
                            className="group flex items-center gap-4 py-2.5 md:gap-6 md:py-3"
                          >
                            <span className="index w-6 shrink-0 text-ash">{String(i + 1).padStart(2, '0')}</span>
                            {item.image && (
                              <span className="relative block h-11 w-11 shrink-0 overflow-hidden lg:hidden">
                                <Img media={item.image} fill sizes="44px" />
                              </span>
                            )}
                            <span
                              className={cn(
                                'display weight-shift text-[clamp(2.1rem,8.6vw,4.6rem)] leading-[1.02] transition-[color,opacity] duration-500 2xl:text-[5.2rem]',
                                active ? 'display-italic text-bone' : 'text-bone/80 group-hover:text-bone',
                              )}
                            >
                              {item.label}
                            </span>
                            <span className="ml-auto flex items-center gap-3">
                              {active && (
                                <span className="label flex items-center gap-2 text-bone-2">
                                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--color-magenta)]" /> <span className="hidden sm:inline">Estás aquí</span>
                                </span>
                              )}
                              <span aria-hidden className="hidden -translate-x-3 opacity-0 transition-all duration-500 ease-[var(--ease-luxe)] group-hover:translate-x-0 group-hover:opacity-100 md:block">
                                <Icon name="arrowUpRight" size={22} />
                              </span>
                            </span>
                          </Link>
                        </motion.div>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <motion.aside
                className="flex flex-col justify-between gap-10 lg:col-span-4 lg:col-start-9"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.55, duration: 1, ease: EASE_LUXE } }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
              >
                <div className="relative hidden aspect-[4/5] overflow-hidden bg-ink-2 lg:block">
                  <AnimatePresence initial={false}>
                    {previewItem?.image && (
                      <motion.div
                        key={previewItem.href}
                        className="absolute inset-0"
                        initial={{ clipPath: 'inset(100% 0% 0% 0%)', scale: 1.12 }}
                        animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.3 } }}
                        transition={{ duration: 0.9, ease: EASE_CINE }}
                      >
                        <Img media={previewItem.image} fill sizes="32vw" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {previewItem?.note && (
                    <p className="label absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink/90 to-transparent p-5 pt-14 text-bone-2">{previewItem.note}</p>
                  )}
                </div>
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <ul className="flex flex-col gap-2">
                    {secondary.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} aria-current={isActive(s.href) ? 'page' : undefined} className="label link text-bone-2 hover:text-bone">
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-col gap-3">
                    {locations.length > 0 && <p className="label text-ash">{locations.join(' — ')}</p>}
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {socials.map((s) => (
                        <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="label link text-bone-2 hover:text-bone">
                          {s.label}
                        </a>
                      ))}
                    </div>
                    {whatsappHref && (
                      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 text-bone">
                        <Icon name="whatsapp" size={16} /> WhatsApp
                      </a>
                    )}
                    <SoundToggle className="lg:hidden" />
                  </div>
                </div>
              </motion.aside>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
