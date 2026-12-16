'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useId, useState } from 'react';
import { cn } from '@/lib/cn';
import { BODY_ZONE_LABEL } from '@/lib/labels';
import type { BodyZone } from '@/lib/types';

export type BodySide = 'front' | 'back';

/** Zonas que se ven en cada vista. "Brazo completo" y "Pierna completa" iluminan sus segmentos. */
export const ZONES_BY_SIDE: Record<BodySide, BodyZone[]> = {
  front: ['neck', 'chest', 'ribs', 'upper_arm', 'forearm', 'hand', 'thigh', 'calf'],
  back: ['neck', 'back', 'upper_arm', 'forearm', 'hand', 'thigh', 'calf'],
};
const GROUPS: Partial<Record<BodyZone, BodyZone[]>> = { arm: ['upper_arm', 'forearm'], leg: ['thigh', 'calf'] };

/** Vista en la que conviene mostrar una zona (las que solo existen de un lado). */
export function sideFor(zone: BodyZone | undefined, current: BodySide): BodySide {
  if (zone === 'chest' || zone === 'ribs') return 'front';
  if (zone === 'back') return 'back';
  return current;
}

const lit = (part: BodyZone, selected: BodyZone | undefined) => selected === part || (selected ? GROUPS[selected]?.includes(part) : false);

/**
 * Silueta segmentada (frente y espalda). Es un apoyo visual para el puntero: la lista de
 * zonas junto al mapa es el control accesible equivalente (teclado y lector de pantalla).
 */
export function BodyMap({
  value,
  side,
  onSide,
  onSelect,
  interactive = true,
  className,
}: {
  value: BodyZone | undefined;
  side: BodySide;
  onSide?: (s: BodySide) => void;
  onSelect?: (zone: BodyZone, side: BodySide) => void;
  interactive?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<BodyZone | null>(null);
  const gid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const caption = hover ?? value;

  // Funciones de dibujo (no componentes) para que el hover no remonte el SVG.
  const part = (zone: BodyZone, children: React.ReactNode) => {
    const on = lit(zone, value);
    return (
      <g
        key={zone}
        onClick={interactive ? () => onSelect?.(zone, side) : undefined}
        onPointerEnter={interactive ? () => setHover(zone) : undefined}
        onPointerLeave={interactive ? () => setHover(null) : undefined}
        className={cn(
          'transition-[fill,stroke,opacity] duration-500',
          interactive && 'cursor-pointer',
          on ? 'stroke-bone/70' : cn('fill-bone/[0.07] stroke-bone/25', interactive && 'hover:fill-bone/20 hover:stroke-bone/60'),
        )}
        style={on ? { fill: `url(#p${gid})`, filter: `url(#g${gid})` } : undefined}
        data-cursor={interactive ? BODY_ZONE_LABEL[zone] : undefined}
      >
        {children}
      </g>
    );
  };
  const mirror = (children: React.ReactNode) => (
    <>
      {children}
      <g transform="matrix(-1 0 0 1 200 0)">{children}</g>
    </>
  );
  const neutral = 'fill-bone/[0.035] stroke-bone/15';

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {onSide && (
        <div className="mb-5 flex gap-1 border border-line p-1" role="group" aria-label="Vista del cuerpo">
          {(['front', 'back'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={side === s} onClick={() => onSide(s)} className={cn('label px-4 py-2 transition-colors', side === s ? 'bg-bone text-ink' : 'text-ash hover:text-bone')}>
              {s === 'front' ? 'Frente' : 'Espalda'}
            </button>
          ))}
        </div>
      )}
      <div className="relative w-full" style={{ aspectRatio: '200 / 400' }}>
        <AnimatePresence initial={false} mode="wait">
          <motion.svg
            key={side}
            viewBox="0 0 200 400"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-hidden
            initial={reduce ? { opacity: 0 } : { opacity: 0, scaleX: 0.2 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scaleX: 0.2 }}
            transition={{ duration: reduce ? 0.15 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            strokeWidth={0.8}
            strokeLinejoin="round"
          >
            <defs>
              <linearGradient id={`p${gid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6a2fe0" />
                <stop offset="0.45" stopColor="#d4207a" />
                <stop offset="1" stopColor="#dc5a1c" />
              </linearGradient>
              <filter id={`g${gid}`} x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Cabeza, abdomen/glúteos y pies: referencia, no zona */}
            <ellipse cx="100" cy="26" rx="15" ry="19" className={neutral} />
            <path d="M71 172 Q100 182 129 172 L131 198 Q100 210 69 198 Z" className={neutral} />
            {mirror(<ellipse cx="86" cy="384" rx="10" ry="5.5" className={neutral} />)}

            {part('neck', <path d="M92 44 L108 44 L110 60 Q100 64 90 60 Z" />)}

            {side === 'front' ? (
              <>
                {part('chest', <path d="M72 66 Q86 60 100 62 Q114 60 128 66 Q134 70 134 80 L131 112 Q100 120 69 112 L66 80 Q66 70 72 66 Z" />)}
                <path d="M84 121 Q100 125 116 121 L116 166 Q100 172 84 166 Z" className={neutral} />
                {part('ribs', mirror(<path d="M69 117 L80 121 L80 165 L71 163 Q67 140 69 117 Z" />))}
              </>
            ) : (
              part('back', <path d="M72 66 Q86 60 100 62 Q114 60 128 66 Q134 70 134 80 L131 118 L130 166 Q100 174 70 166 L69 118 L66 80 Q66 70 72 66 Z" />)
            )}

            {part('upper_arm', mirror(<rect x="50" y="70" width="15" height="58" rx="7.5" transform="rotate(9 57.5 70)" />))}
            {part('forearm', mirror(<rect x="41" y="131" width="13" height="56" rx="6.5" transform="rotate(9 47.5 131)" />))}
            {part('hand', mirror(<ellipse cx="37.5" cy="201" rx="7" ry="10.5" transform="rotate(9 37.5 201)" />))}
            {part('thigh', mirror(<path d="M72 202 Q86 208 98 206 L96 286 Q88 290 78 286 Q71 244 72 202 Z" />))}
            {part('calf', mirror(<path d="M78 292 Q87 295 95 292 L93 370 Q87 374 81 370 Q75 330 78 292 Z" />))}
          </motion.svg>
        </AnimatePresence>
      </div>
      {interactive && (
        <p className="label mt-5 h-4 text-center text-ash" aria-hidden>
          {caption ? <span className="text-bone">{BODY_ZONE_LABEL[caption]}</span> : side === 'front' ? 'Vista frontal · toca una zona' : 'Vista posterior · toca una zona'}
        </p>
      )}
    </div>
  );
}
