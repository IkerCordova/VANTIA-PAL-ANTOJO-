'use client';

import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Aparece al entrar en pantalla: sube, se enfoca y gana opacidad. */
export function Revelar({
  children,
  retraso = 0,
  className,
  como = 'div',
}: {
  children: ReactNode;
  retraso?: number;
  className?: string;
  como?: 'div' | 'li' | 'section' | 'p';
}) {
  const M = motion[como];
  return (
    <M
      className={className}
      initial={{ opacity: 0, y: 36, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 1.1, delay: retraso, ease: EASE }}
    >
      {children}
    </M>
  );
}

/**
 * Titular que se revela palabra por palabra desde una máscara.
 * Las palabras entre *asteriscos* van en cursiva con el degradado de brasa.
 */
export function Titular({
  texto,
  className,
  como: Etiqueta = 'h2',
  retraso = 0,
}: {
  texto: string;
  className?: string;
  como?: 'h1' | 'h2' | 'h3' | 'p';
  retraso?: number;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const visto = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const partes = texto.split(/(\*[^*]+\*)/g).filter(Boolean);
  let i = 0;
  return (
    <Etiqueta ref={ref} className={cn('display', className)}>
      <span className="sr-only">{texto.replace(/\*/g, '')}</span>
      <span aria-hidden>
        {partes.map((parte, k) => {
          const enfasis = parte.startsWith('*');
          const palabras = parte.replace(/\*/g, '').split(/(\s+)/);
          return (
            <span key={k} className={enfasis ? 'texto-brasa italic' : undefined}>
              {palabras.map((p, j) => {
                if (/^\s+$/.test(p)) return ' ';
                if (p === '\n') return <br key={j} />;
                const n = i++;
                return (
                  <span
                    key={j}
                    className={cn(
                      'inline-block overflow-hidden pb-[0.1em] align-top -mb-[0.1em]',
                      // La cursiva sobresale: se le da aire dentro de la máscara sin separar la puntuación.
                      enfasis && 'pr-[0.1em] -mr-[0.1em]',
                    )}
                  >
                    <motion.span
                      className={cn('inline-block', enfasis && 'texto-brasa')}
                      initial={{ y: '105%' }}
                      animate={{ y: visto ? '0%' : '105%' }}
                      transition={{ duration: 1.15, delay: retraso + n * 0.045, ease: EASE }}
                    >
                      {p}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </Etiqueta>
  );
}

/** Cifra que cuenta hasta su valor al aparecer. */
export function Contador({ valor, className }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reducido = useReducedMotion();
  const [n, setN] = useState(valor);
  useEffect(() => {
    if (!visto || reducido) return;
    const c = animate(0, valor, { duration: 1.6, ease: EASE, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [visto, valor, reducido]);
  return (
    <span ref={ref} className={className}>
      {n}
    </span>
  );
}

/** Rótulo de sección con número y línea. */
export function RotuloSeccion({ numero, texto, claro }: { numero: string; texto: string; claro?: boolean }) {
  return (
    <Revelar>
      <p className={cn('rotulo flex items-center gap-4', claro ? 'text-tinta-2' : 'text-sal-2')}>
        <span className={claro ? 'text-brasa' : 'text-llama'}>{numero}</span>
        <span className={cn('h-px w-10', claro ? 'bg-tinta/25' : 'bg-sal/25')} />
        {texto}
      </p>
    </Revelar>
  );
}
