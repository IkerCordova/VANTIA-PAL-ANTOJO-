'use client';

import { motion, useReducedMotion } from 'motion/react';
import { BODY_ZONE_LABEL, SIZE_LABEL } from '@/lib/labels';
import type { PricingConfig } from '@/lib/pricing/engine';
import type { BodyZone, SizeTier } from '@/lib/types';

/**
 * Medidas aproximadas de un adulto promedio (ancho × alto, cm). Solo sirven para dibujar
 * la escala de referencia: no son medidas del cliente ni intervienen en el precio.
 */
const ZONE_CM: Record<BodyZone, [number, number]> = {
  neck: [12, 10],
  chest: [40, 26],
  back: [44, 58],
  ribs: [18, 30],
  arm: [14, 60],
  upper_arm: [14, 28],
  forearm: [10, 26],
  hand: [9, 18],
  thigh: [18, 42],
  calf: [13, 36],
  leg: [18, 86],
  other: [30, 30],
};
const TIER_SIDE: Record<SizeTier, number> = { small: 6, medium: 12, large: 22, xlarge: 38 };

/** Lado mayor representativo de un tamaño: 80 % del máximo que el estudio configuró, o un valor de referencia. */
export function tierSide(tier: SizeTier, pricing: PricingConfig) {
  const t = pricing.size_tiers.find((x) => x.tier === tier);
  return t?.max_cm ? Math.round(t.max_cm * 0.8) : TIER_SIDE[tier];
}

export function SizeScale({ zone, tier, widthCm, heightCm, pricing }: { zone: BodyZone | undefined; tier: SizeTier | undefined; widthCm: number | null; heightCm: number | null; pricing: PricingConfig }) {
  const reduce = useReducedMotion();
  const z = zone ?? 'other';
  const [zw, zh] = ZONE_CM[z];
  const side = tier ? tierSide(tier, pricing) : null;
  const w = widthCm ?? (side ? Math.round(side * 0.8) : null);
  const h = heightCm ?? side;

  // Lienzo de 200×200 con la zona centrada a escala.
  const box = 168;
  const scale = box / Math.max(zw, zh, w ?? 0, h ?? 0);
  const ZW = zw * scale;
  const ZH = zh * scale;
  const TW = (w ?? 0) * scale;
  const TH = (h ?? 0) * scale;
  const over = w != null && h != null && (w > zw || h > zh);
  const ease = [0.16, 1, 0.3, 1] as const;

  return (
    <figure className="border border-line p-5">
      <svg viewBox="0 0 200 200" className="mx-auto block h-auto w-full max-w-[260px]" aria-hidden>
        <defs>
          <linearGradient id="size-pigment" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6a2fe0" />
            <stop offset="0.5" stopColor="#d4207a" />
            <stop offset="1" stopColor="#dc5a1c" />
          </linearGradient>
        </defs>
        <motion.rect
          initial={false}
          animate={{ x: 100 - ZW / 2, y: 100 - ZH / 2, width: ZW, height: ZH }}
          transition={{ duration: reduce ? 0 : 0.6, ease }}
          rx={Math.min(ZW, ZH) * 0.35}
          className="fill-bone/[0.05] stroke-bone/40"
          strokeDasharray="3 3"
          strokeWidth={0.8}
        />
        {w != null && h != null && (
          <motion.rect
            initial={false}
            animate={{ x: 100 - TW / 2, y: 100 - TH / 2, width: TW, height: TH }}
            transition={{ duration: reduce ? 0 : 0.6, ease }}
            rx={2}
            fill="url(#size-pigment)"
            opacity={0.85}
          />
        )}
      </svg>
      <figcaption className="mt-4 grid gap-1 text-center text-sm" aria-live="polite">
        {w != null && h != null ? (
          <span className="text-bone">
            ≈ {w} × {h} cm{!widthCm && !heightCm && tier ? ` · ${SIZE_LABEL[tier].toLowerCase()}` : ''}
          </span>
        ) : (
          <span className="text-ash">Elige un tamaño o mueve las medidas.</span>
        )}
        <span className="text-xs text-ash">
          Sobre {zone ? BODY_ZONE_LABEL[z].toLowerCase() : 'una zona'} de referencia (≈ {zw} × {zh} cm). Proporción aproximada.
        </span>
        {over && <span className="text-xs text-bone-2">La pieza supera la zona de referencia: puede extenderse a zonas vecinas.</span>}
      </figcaption>
    </figure>
  );
}
