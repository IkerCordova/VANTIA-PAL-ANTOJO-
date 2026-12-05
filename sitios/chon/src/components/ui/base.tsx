'use client';

import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { forwardRef, useRef, type ComponentProps, type ReactNode } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { cn } from '@/lib/cn';
import { ruta } from '@/lib/ruta';

/* ───────────── Emblema: el camarón en llamas de la carta, a línea ───────────── */

export function Emblema({
  className,
  variante = 'linea',
  titulo,
}: {
  className?: string;
  variante?: 'linea' | 'silueta';
  titulo?: string;
}) {
  const url = ruta(`/marca/emblema-${variante}.svg`);
  return (
    <span
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
      className={cn('inline-block bg-current', className)}
      style={{
        aspectRatio: '1 / 1',
        WebkitMaskImage: `url(${url})`,
        maskImage: `url(${url})`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
      }}
    />
  );
}

/* ───────────── Logotipo ─────────────
   Mientras no exista el logotipo oficial se usa un logotipo tipográfico provisional
   con el emblema real de la carta. */

export function Logotipo({ className, compacto = false }: { className?: string; compacto?: boolean }) {
  const logo = RESTAURANTE.logo;
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={ruta(logo.src)} width={logo.ancho} height={logo.alto} alt={RESTAURANTE.nombre} className={className} />
    );
  }
  return (
    <span className={cn('inline-flex items-center gap-2.5 leading-none', className)}>
      <Emblema className="h-[1.35em] w-[1.35em] text-llama" />
      {!compacto && (
        <span className="font-display text-[1.45em] tracking-[0.08em]" style={{ fontVariant: 'small-caps' }}>
          {RESTAURANTE.nombre}
        </span>
      )}
      <span className="sr-only">{RESTAURANTE.nombre}</span>
    </span>
  );
}

/* ───────────── Flama: marca de los destacados de la carta ───────────── */

export function Flama({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('h-3.5 w-3.5', className)} aria-hidden>
      <defs>
        <linearGradient id="flama-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c42b22" />
          <stop offset=".55" stopColor="#e8571f" />
          <stop offset="1" stopColor="#e9a23b" />
        </linearGradient>
      </defs>
      <path
        fill="url(#flama-g)"
        d="M12.6 1.8c.4 3-1.3 4.6-2.9 6.3C8 9.9 6.4 11.7 6.4 14.6A5.6 5.6 0 0 0 12 20.2a5.6 5.6 0 0 0 5.6-5.6c0-2.2-1-3.7-2-5 .1 1.4-.4 2.6-1.5 3.1.6-3.4-.4-7.4-1.5-10.9Zm-.4 18.4a2.6 2.6 0 0 1-2.6-2.6c0-1.5 1.2-2.4 2-3.4.3 1 .9 1.6 1.6 2 .1-.3.2-.7.1-1.1.9.8 1.5 1.6 1.5 2.5a2.6 2.6 0 0 1-2.6 2.6Z"
      />
    </svg>
  );
}

/* ───────────── Dato pendiente ─────────────
   Marca, de forma explícita, un dato que el restaurante no ha confirmado.
   En producción (`mostrarPendientes: false`) no se muestra. */

export function Pendiente({ campo, className, claro }: { campo: string; className?: string; claro?: boolean }) {
  if (!RESTAURANTE.mostrarPendientes) return null;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-dashed px-3 py-1.5 align-middle',
        claro ? 'border-tinta/30 text-tinta-2' : 'border-sal/25 text-sal-2',
        className,
      )}
      title={`Dato por confirmar: ${campo}. Se edita en src/content/restaurante.ts`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-ambar" style={{ animation: 'brillo 2.4s ease-in-out infinite' }} />
      <span className="rotulo !text-[10px] !tracking-[0.14em]">Por confirmar · {campo}</span>
    </span>
  );
}

/* ───────────── Botón con atracción magnética sutil ───────────── */

type BotonProps = {
  variante?: 'brasa' | 'linea' | 'claro' | 'tinta';
  icono?: ReactNode;
  children: ReactNode;
  className?: string;
} & (({ href: string } & Omit<ComponentProps<'a'>, 'ref'>) | ({ href?: undefined } & Omit<ComponentProps<'button'>, 'ref'>));

const estilos = {
  brasa: 'bg-llama text-carbon hover:bg-ambar',
  linea: 'border border-sal/25 text-sal hover:border-sal/70 hover:bg-sal/[0.04]',
  claro: 'bg-sal text-carbon hover:bg-white',
  tinta: 'bg-tinta text-papel hover:bg-carbon',
};

export const Boton = forwardRef<HTMLElement, BotonProps>(function Boton(
  { variante = 'brasa', icono, children, className, ...resto },
  _ref,
) {
  const reducido = useReducedMotion();
  const caja = useRef<HTMLSpanElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });

  const mover = (e: React.PointerEvent) => {
    if (reducido || e.pointerType !== 'mouse' || !caja.current) return;
    const r = caja.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.18);
    y.set((e.clientY - r.top - r.height / 2) * 0.28);
  };
  const soltar = () => {
    x.set(0);
    y.set(0);
  };

  const interior = (
    <>
      <span className="relative z-10">{children}</span>
      {icono && (
        <span className="relative z-10 transition-transform duration-500 ease-[var(--ease-lujo)] group-hover:translate-x-1">
          {icono}
        </span>
      )}
    </>
  );
  const clases = cn(
    'group relative inline-flex min-h-12 items-center justify-center gap-3 overflow-hidden rounded-full px-6 text-[13px] font-medium tracking-[0.04em] transition-colors duration-500 ease-[var(--ease-lujo)] disabled:cursor-not-allowed disabled:opacity-40',
    estilos[variante],
    className,
  );

  return (
    <motion.span
      ref={caja}
      style={{ x, y }}
      onPointerMove={mover}
      onPointerLeave={soltar}
      className="inline-flex"
      data-cursor="activo"
    >
      {'href' in resto && resto.href !== undefined ? (
        <a {...(resto as ComponentProps<'a'>)} className={clases}>
          {interior}
        </a>
      ) : (
        <button type="button" {...(resto as ComponentProps<'button'>)} className={clases}>
          {interior}
        </button>
      )}
    </motion.span>
  );
});

/* ───────────── Flecha ───────────── */

export function Flecha({ className, direccion = 'derecha' }: { className?: string; direccion?: 'derecha' | 'abajo' | 'diagonal' }) {
  const rot = { derecha: 0, abajo: 90, diagonal: -45 }[direccion];
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('h-4 w-4', className)}
      style={{ transform: `rotate(${rot}deg)` }}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      aria-hidden
    >
      <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
