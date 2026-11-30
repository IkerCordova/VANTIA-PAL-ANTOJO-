'use client';

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { DESTACADOS, etiquetaPrecio, type PlatilloEnCarta } from '@/lib/carta';
import { fotoDe } from '@/lib/fotos';
import { cn } from '@/lib/cn';
import { useExperiencia } from '../Experiencia';
import { Flama } from '../ui/base';
import { ImagenPlatillo } from '../ui/Plato';
import { Revelar, RotuloSeccion, Titular } from '../ui/Revelar';

function Tarjeta({ p, i, total }: { p: PlatilloEnCarta; i: number; total: number }) {
  const { abrirPlatillo } = useExperiencia();
  const reducido = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });

  const inclinar = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducido || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 8);
  };
  const soltar = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.button
      type="button"
      onClick={() => abrirPlatillo(p.id)}
      onPointerMove={inclinar}
      onPointerLeave={soltar}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      className="group relative flex w-[78vw] shrink-0 snap-start flex-col text-left sm:w-[400px] lg:w-[430px]"
      data-cursor-texto="Ver"
      aria-label={`${p.nombre}, ${etiquetaPrecio(p)}. Ver detalle`}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] border border-sal/10 bg-carbon-2">
        <div
          aria-hidden
          className="absolute inset-0 opacity-70 transition-opacity duration-700 group-hover:opacity-100"
          style={{ background: 'radial-gradient(80% 60% at 50% 70%, rgba(232,87,31,.18), transparent 70%)' }}
        />
        <div
          className={cn(
            'absolute transition-transform duration-[1.2s] ease-[var(--ease-lujo)]',
            fotoDe(p.id) ? 'inset-0 group-hover:scale-[1.05]' : 'inset-[9%] group-hover:rotate-[8deg] group-hover:scale-[1.06]',
          )}
        >
          <ImagenPlatillo platillo={p} animado={false} sizes="(min-width: 640px) 430px, 78vw" />
        </div>
        <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-carbon/70 to-transparent" />
        <div className="absolute inset-x-5 top-5 flex items-center justify-between">
          <span className="rotulo text-ceniza">
            {String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <span className="flex items-center gap-2 rounded-full border border-sal/10 bg-carbon/60 px-3 py-1.5 backdrop-blur">
            <Flama />
            <span className="rotulo !text-[9.5px] text-sal-2">{p.categoriaNombre}</span>
          </span>
        </div>
      </div>
      <div className="mt-5 flex items-start justify-between gap-6 px-1">
        <h3 className="display text-[clamp(30px,3vw,40px)] leading-[0.95] text-sal transition-colors duration-500 group-hover:text-ambar">
          {p.nombre}
        </h3>
        <span className="cifra whitespace-nowrap pt-1 text-[24px] text-sal">{etiquetaPrecio(p)}</span>
      </div>
      {p.presentacion && <p className="rotulo mt-3 px-1 text-ceniza">{p.presentacion}</p>}
    </motion.button>
  );
}

export function Destacados() {
  const contenedor = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const [recorrido, setRecorrido] = useState(0);
  const [escritorio, setEscritorio] = useState(false);
  const reducido = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: contenedor, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -recorrido]);
  const barra = useTransform(scrollYProgress, [0, 1], [0.1, 1]);

  // En escritorio, el scroll vertical desplaza la galería horizontalmente (sección fija).
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const actualizar = () => setEscritorio(mq.matches && !reducido);
    actualizar();
    mq.addEventListener('change', actualizar);
    return () => mq.removeEventListener('change', actualizar);
  }, [reducido]);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const medir = () => setRecorrido(Math.max(0, el.scrollWidth - window.innerWidth));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    window.addEventListener('resize', medir);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [escritorio]);

  const encabezado = (
    <div className="contenedor flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <RotuloSeccion numero="02" texto="Con flama" />
        <Titular texto="Los que llevan *flama*." className="mt-6 text-[clamp(48px,7vw,112px)] text-sal" />
      </div>
      <Revelar retraso={0.2} className="max-w-[36ch] text-[16px] leading-relaxed text-sal-2 lg:pb-3">
        En la carta impresa, una flama señala estos {DESTACADOS.length} platillos. Tócalos para ver ingredientes, gramaje y precio.
      </Revelar>
    </div>
  );

  const tarjetas = DESTACADOS.map((p, i) => <Tarjeta key={p.id} p={p} i={i} total={DESTACADOS.length} />);

  if (escritorio) {
    return (
      <section id="destacados" aria-label="Platillos con flama" ref={contenedor} className="relative bg-carbon" style={{ height: `calc(100vh + ${recorrido}px)` }}>
        <div className="sticky top-0 flex h-screen flex-col justify-center gap-12 overflow-hidden pt-[var(--header-h)]">
          {encabezado}
          <motion.div ref={pista} style={{ x }} className="flex gap-8 pl-[var(--gutter)] pr-[var(--gutter)]">
            {tarjetas}
          </motion.div>
          <div className="contenedor">
            <div className="h-px w-full bg-sal/10">
              <motion.div className="h-px origin-left bg-llama" style={{ scaleX: barra }} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="destacados" aria-label="Platillos con flama" ref={contenedor} className="relative bg-carbon py-[clamp(72px,10vw,140px)]">
      {encabezado}
      <div
        ref={pista}
        className="sin-barra mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pb-4"
      >
        {tarjetas}
      </div>
    </section>
  );
}
