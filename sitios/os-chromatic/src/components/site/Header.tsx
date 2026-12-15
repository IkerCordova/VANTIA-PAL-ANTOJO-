'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '@/components/ui/Icon';
import { getLenis } from '@/components/motion/Motion';
import { cn } from '@/lib/cn';

export interface NavItem {
  href: string;
  label: string;
}

export function Header({
  brand,
  nav,
  socials,
  whatsappHref,
}: {
  brand: string;
  nav: NavItem[];
  socials: { label: string; href: string }[];
  whatsappHref: string | null;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 240 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const lenis = getLenis();
    if (open) {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
    } else {
      lenis?.start();
      document.documentElement.style.overflow = '';
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <a href="#contenido" className="label sr-only z-[120] bg-bone px-4 py-3 text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-700 ease-[var(--ease-luxe)]',
          'border-b',
          scrolled && !open ? 'border-line bg-ink/80 backdrop-blur-xl' : 'border-transparent bg-transparent',
          hidden && !open ? '-translate-y-full' : 'translate-y-0',
        )}
      >
        <div className="wrap flex h-[var(--header-h)] items-center justify-between gap-6">
          <Link href="/" className="group relative z-[60] flex items-baseline gap-2" aria-label={`${brand}, inicio`}>
            <span className="display-italic text-[26px] leading-none">Os</span>
            <span className="label text-[11px] tracking-[0.32em] text-bone">Chromatic</span>
          </Link>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={cn('label link py-1 transition-colors', isActive(item.href) ? 'text-bone' : 'text-bone-2 hover:text-bone')}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="relative z-[60] flex items-center gap-3">
            <Link href="/reservar" className="btn btn-solid hidden min-h-[42px] px-5 sm:inline-flex" aria-current={isActive('/reservar') ? 'page' : undefined}>
              Reservar
            </Link>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center lg:hidden"
              aria-expanded={open}
              aria-controls="menu-movil"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="relative block h-3 w-7">
                <span className={cn('absolute left-0 h-px w-full bg-bone transition-transform duration-500 ease-[var(--ease-luxe)]', open ? 'top-1.5 rotate-45' : 'top-0')} />
                <span className={cn('absolute left-0 h-px w-full bg-bone transition-transform duration-500 ease-[var(--ease-luxe)]', open ? 'top-1.5 -rotate-45' : 'top-3')} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-movil"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            className="fixed inset-0 z-40 flex flex-col bg-ink lg:hidden"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
          >
            <nav aria-label="Menú móvil" className="wrap flex flex-1 flex-col justify-center pt-[var(--header-h)]">
              <ul className="flex flex-col gap-1">
                {[{ href: '/', label: 'Inicio' }, ...nav, { href: '/reservar', label: 'Reservar' }].map((item, i) => (
                  <li key={item.href} className="overflow-hidden">
                    <motion.div
                      initial={{ y: '110%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '110%' }}
                      transition={{ duration: 0.9, delay: 0.15 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Link
                        href={item.href}
                        aria-current={isActive(item.href) ? 'page' : undefined}
                        className={cn('display flex items-baseline gap-4 py-1.5 text-[clamp(2.6rem,11vw,4.5rem)]', isActive(item.href) ? 'text-bone' : 'text-bone/55')}
                      >
                        <span className="label w-6 text-ash">{String(i + 1).padStart(2, '0')}</span>
                        {item.label}
                      </Link>
                    </motion.div>
                  </li>
                ))}
              </ul>
            </nav>
            <motion.div
              className="wrap flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 pb-[max(24px,env(safe-area-inset-bottom))]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.6 } }}
              exit={{ opacity: 0 }}
            >
              <div className="flex gap-5">
                {socials.map((s) => (
                  <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="label text-bone-2 hover:text-bone">
                    {s.label}
                  </a>
                ))}
              </div>
              {whatsappHref && (
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 text-bone">
                  <Icon name="whatsapp" size={16} /> WhatsApp
                </a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
