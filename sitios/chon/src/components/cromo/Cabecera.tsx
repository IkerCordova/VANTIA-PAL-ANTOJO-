'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { cn } from '@/lib/cn';
import { enlaceTel } from '@/lib/enlaces';
import { useExperiencia } from '../Experiencia';
import { Boton, Emblema, Flecha, Logotipo, Pendiente } from '../ui/base';

export const NAVEGACION = [
  { href: '#carta', texto: 'Carta' },
  { href: '#destacados', texto: 'Con flama' },
  { href: '#sucursales', texto: 'Sucursales' },
  { href: '#reservar', texto: 'Reservar' },
];

export function Cabecera() {
  const [solida, setSolida] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const { detenerScroll, irA } = useExperiencia();
  const { scrollYProgress } = useScroll();
  const progreso = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    let ultimo = window.scrollY;
    const alMover = () => {
      const y = window.scrollY;
      setSolida(y > 24);
      // Se oculta al bajar y reaparece al subir, para dejar espacio a la carta.
      const ocultar = y > 640 && y > ultimo + 2;
      const mostrar = y < ultimo - 2 || y < 640;
      if (ocultar) setOculta(true);
      else if (mostrar) setOculta(false);
      ultimo = y;
    };
    alMover();
    window.addEventListener('scroll', alMover, { passive: true });
    return () => window.removeEventListener('scroll', alMover);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.cabecera = oculta && !abierto ? 'oculta' : 'visible';
  }, [oculta, abierto]);

  useEffect(() => detenerScroll(abierto), [abierto, detenerScroll]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-700 ease-[var(--ease-lujo)]',
        solida ? 'border-b border-sal/[0.08] bg-carbon/75 backdrop-blur-xl' : 'border-b border-transparent',
        oculta && !abierto ? '-translate-y-full' : 'translate-y-0',
      )}
    >
      <div className="contenedor flex h-[var(--header-h)] items-center justify-between gap-6">
        <a href="#inicio" className="text-[17px] text-sal" aria-label={`${RESTAURANTE.nombre}, ir al inicio`} data-cursor="activo">
          <Logotipo />
        </a>

        <nav aria-label="Principal" className="hidden items-center gap-9 lg:flex">
          {NAVEGACION.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="rotulo group relative py-2 text-sal-2 transition-colors duration-300 hover:text-sal"
              data-cursor="activo"
            >
              {n.texto}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-right scale-x-0 bg-llama transition-transform duration-500 ease-[var(--ease-lujo)] group-hover:origin-left group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Boton href="#reservar" className="!hidden !min-h-10 !px-5 sm:!inline-flex" icono={<Flecha />}>
            Reservar mesa
          </Boton>

          <Dialog.Root open={abierto} onOpenChange={setAbierto}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="relative grid h-11 w-11 place-items-center rounded-full border border-sal/20 lg:hidden"
                aria-label="Abrir menú"
              >
                <span className="block h-px w-4 -translate-y-[3px] bg-sal" />
                <span className="absolute block h-px w-4 translate-y-[3px] bg-sal" />
              </button>
            </Dialog.Trigger>
            <AnimatePresence>
              {abierto && (
                <Dialog.Portal forceMount>
                  <Dialog.Content forceMount asChild aria-describedby={undefined}>
                    <motion.div
                      className="fixed inset-0 z-[70] flex flex-col bg-carbon"
                      initial={{ clipPath: 'inset(0 0 100% 0)' }}
                      animate={{ clipPath: 'inset(0 0 0% 0)' }}
                      exit={{ clipPath: 'inset(0 0 100% 0)' }}
                      transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
                    >
                      <Dialog.Title className="sr-only">Menú</Dialog.Title>
                      <div className="contenedor flex h-[var(--header-h)] items-center justify-between">
                        <span className="text-[17px]">
                          <Logotipo />
                        </span>
                        <Dialog.Close
                          className="grid h-11 w-11 place-items-center rounded-full border border-sal/20"
                          aria-label="Cerrar menú"
                        >
                          <span className="absolute block h-px w-4 rotate-45 bg-sal" />
                          <span className="absolute block h-px w-4 -rotate-45 bg-sal" />
                        </Dialog.Close>
                      </div>
                      <nav aria-label="Menú móvil" className="contenedor flex flex-1 flex-col justify-center gap-2">
                        {NAVEGACION.map((n, i) => (
                          <motion.a
                            key={n.href}
                            href={n.href}
                            onClick={(e) => {
                              // Primero se cierra el menú (libera el scroll) y luego se viaja a la sección.
                              e.preventDefault();
                              setAbierto(false);
                              setTimeout(() => irA(n.href), 520);
                            }}
                            initial={{ y: 40, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.25 + i * 0.07, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            className="flex items-baseline gap-5 border-b border-sal/10 py-4"
                          >
                            <span className="rotulo text-ceniza">0{i + 1}</span>
                            <span className="display text-[13vw] leading-none sm:text-[64px]">{n.texto}</span>
                          </motion.a>
                        ))}
                      </nav>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6, duration: 0.8 }}
                        className="contenedor flex items-end justify-between gap-4 pb-[max(24px,env(safe-area-inset-bottom))]"
                      >
                        <div className="flex flex-col gap-2 text-sm text-sal-2">
                          {RESTAURANTE.contacto.telefono ? (
                            <a href={enlaceTel(RESTAURANTE.contacto.telefono)}>{RESTAURANTE.contacto.telefono}</a>
                          ) : (
                            <Pendiente campo="Teléfono" />
                          )}
                        </div>
                        <Emblema className="h-14 w-14 text-llama/80" />
                      </motion.div>
                    </motion.div>
                  </Dialog.Content>
                </Dialog.Portal>
              )}
            </AnimatePresence>
          </Dialog.Root>
        </div>
      </div>

      {/* Progreso de lectura */}
      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-gradient-to-r from-ambar via-llama to-brasa"
        style={{ scaleX: progreso }}
      />
    </header>
  );
}
