'use client';

import dynamic from 'next/dynamic';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { CIFRAS } from '@/lib/carta';
import { ruta } from '@/lib/ruta';
import { Boton, Flecha } from '../ui/base';
import type { EstadoEscena } from './Escena';
import { useExperiencia } from '../Experiencia';

const Escena = dynamic(() => import('./Escena'), { ssr: false });

function soportaWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const entrada = (retraso: number, activo: boolean) => ({
  initial: { y: '108%' },
  animate: { y: activo ? '0%' : '108%' },
  transition: { duration: 1.35, delay: retraso, ease: [0.22, 1, 0.36, 1] as const },
});

const aparecer = (retraso: number, activo: boolean) => ({
  initial: { opacity: 0, y: 18 },
  animate: activo ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
  transition: { duration: 1.2, delay: retraso, ease: [0.22, 1, 0.36, 1] as const },
});

export function Hero() {
  const seccion = useRef<HTMLElement>(null);
  const estado = useRef<EstadoEscena>({ progreso: 0, px: 0, py: 0 });
  const reducido = !!useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [lista, setLista] = useState(false);
  const { revelado } = useExperiencia();
  const inicio = 0.1;

  const { scrollYProgress } = useScroll({ target: seccion, offset: ['start start', 'end start'] });
  const yTexto = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);
  const opTexto = useTransform(scrollYProgress, [0, 0.65], [1, 0]);
  const opEscena = useTransform(scrollYProgress, [0.35, 1], [1, 0.15]);

  useEffect(() => {
    setWebgl(soportaWebGL());
  }, []);

  useEffect(
    () =>
      scrollYProgress.on('change', (v) => {
        estado.current.progreso = v;
      }),
    [scrollYProgress],
  );

  useEffect(() => {
    if (reducido) return;
    const mover = (e: PointerEvent) => {
      estado.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      estado.current.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', mover, { passive: true });
    return () => window.removeEventListener('pointermove', mover);
  }, [reducido]);

  useEffect(() => {
    const el = seccion.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={seccion}
      id="inicio"
      aria-label={`${RESTAURANTE.nombre}: portada`}
      className="relative isolate h-[100svh] min-h-[620px] overflow-hidden bg-carbon"
    >
      {/* Atmósfera: brasa abajo, mar arriba */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{
          background:
            'radial-gradient(60% 55% at 68% 92%, rgba(232,87,31,.28) 0%, rgba(196,43,34,.10) 38%, transparent 70%), radial-gradient(50% 40% at 85% 8%, rgba(127,166,184,.10) 0%, transparent 70%), #0b0a08',
        }}
      />

      {/* Póster: se ve mientras carga la escena o si el equipo no tiene WebGL */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 transition-opacity duration-[1600ms] ease-[var(--ease-lujo)]"
        style={{ opacity: lista ? 0 : 1 }}
      >
        <picture>
          <source media="(max-width: 767px)" srcSet={ruta('/marca/escena-movil.avif')} type="image/avif" />
          <source media="(max-width: 767px)" srcSet={ruta('/marca/escena-movil.webp')} type="image/webp" />
          <source srcSet={ruta('/marca/escena.avif')} type="image/avif" />
          <img
            src={ruta('/marca/escena.webp')}
            alt=""
            className="h-full w-full object-cover object-[78%_50%] opacity-90 md:object-[70%_50%]"
            fetchPriority="high"
            onError={(e) => ((e.currentTarget.style.display = 'none'))}
          />
        </picture>
      </div>

      {webgl && (
        <motion.div aria-hidden className="absolute inset-0 -z-10" style={{ opacity: opEscena }}>
          <div
            className="absolute inset-0 transition-opacity duration-[1800ms] ease-[var(--ease-lujo)]"
            style={{ opacity: lista ? 1 : 0 }}
          >
            <Escena estado={estado} activo={visible} reducido={reducido} onListo={() => setLista(true)} />
          </div>
        </motion.div>
      )}

      {/* Velos para legibilidad */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[5]"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,10,8,.92) 0%, rgba(11,10,8,.55) 34%, rgba(11,10,8,0) 62%), linear-gradient(0deg, rgba(11,10,8,1) 0%, rgba(11,10,8,0) 26%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[5] md:hidden"
        style={{ background: 'linear-gradient(0deg, rgba(11,10,8,.96) 18%, rgba(11,10,8,.35) 58%, rgba(11,10,8,0) 80%)' }}
      />

      <motion.div style={{ y: yTexto, opacity: opTexto }} className="contenedor relative flex h-full flex-col justify-end pb-[max(28px,5vh)] pt-[calc(var(--header-h)+24px)]">
        <div className="max-w-[980px]">
          <div className="mb-6 overflow-hidden md:mb-8">
            <motion.p {...entrada(inicio, revelado)} className="rotulo flex items-center gap-3 text-sal-2">
              <span className="inline-block h-px w-8 bg-llama" />
              {RESTAURANTE.edicionCarta}
              <span className="hidden sm:inline">· Mariscos, cortes y botanas</span>
            </motion.p>
          </div>

          <h1 className="display text-[clamp(76px,15.5vw,236px)] text-sal">
            <span className="block overflow-hidden pb-[0.04em]">
              <motion.span {...entrada(inicio + 0.08, revelado)} className="block">
                {RESTAURANTE.lema.linea1}
              </motion.span>
            </span>
            <span className="-mt-[0.1em] block overflow-hidden pb-[0.12em] pl-[0.04em]">
              <motion.span {...entrada(inicio + 0.2, revelado)} className="texto-brasa block italic">
                {RESTAURANTE.lema.linea2}
              </motion.span>
            </span>
          </h1>

          <motion.p
            {...aparecer(inicio + 0.55, revelado)}
            className="mt-6 max-w-[34ch] text-[17px] leading-relaxed text-sal-2 md:mt-8 md:max-w-[44ch] md:text-[19px]"
          >
            {RESTAURANTE.bajada}
          </motion.p>

          <motion.div
            {...aparecer(inicio + 0.7, revelado)}
            className="mt-8 flex flex-wrap gap-3 md:mt-10"
          >
            <Boton href="#carta" icono={<Flecha direccion="abajo" />}>
              Explorar la carta
            </Boton>
            <Boton href="#sucursales" variante="linea">
              Sucursales
            </Boton>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: revelado ? 1 : 0 }}
          transition={{ duration: 1.4, delay: inicio + 1 }}
          className="mt-10 hidden items-end justify-between border-t border-sal/10 pt-5 md:flex"
        >
          <a href="#manifiesto" className="rotulo group flex items-center gap-4 text-sal-2 hover:text-sal" data-cursor="activo">
            <span className="relative block h-9 w-px overflow-hidden bg-sal/15">
              <span
                className="absolute inset-x-0 top-0 h-1/2 bg-llama"
                style={{ animation: reducido ? undefined : 'desliza 2.4s var(--ease-cine) infinite' }}
              />
            </span>
            Desliza para descubrir
          </a>
          <dl className="flex gap-10 text-right">
            {[
              [CIFRAS.platillos, 'platillos y combos'],
              [CIFRAS.salsas, 'salsas'],
              [CIFRAS.categorias, 'secciones'],
            ].map(([n, t]) => (
              <div key={t}>
                <dt className="sr-only">{t}</dt>
                <dd className="flex items-baseline gap-2">
                  <span className="cifra text-[34px] leading-none text-sal">{n}</span>
                  <span className="rotulo text-ceniza">{t}</span>
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </motion.div>

    </section>
  );
}
