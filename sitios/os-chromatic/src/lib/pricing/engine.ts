import { z } from 'zod';
import { BODY_ZONE_LABEL, COLOR_LABEL, COMPLEXITY_LABEL, SIZE_LABEL } from '../labels';
import { BODY_ZONES, COLOR_MODES, COMPLEXITIES, SIZE_TIERS, type BodyZone, type ColorMode, type Complexity, type SizeTier } from '../types';

/**
 * MOTOR DE COTIZACIÓN
 *
 * No contiene ningún precio. Todas las cifras salen de la configuración que el estudio
 * captura en el panel (tabla `pricing`). Sin tarifas por tamaño no hay estimación:
 * el cotizador lo dice y la solicitud se cotiza a mano.
 *
 * rango = tarifa del tamaño × complejidad × color × zona × estilo × artista
 * redondeado (mínimo hacia abajo, máximo hacia arriba) y nunca por debajo del mínimo del estudio.
 */

const multiplier = z.number().min(0.1).max(10);

export const sizeTierRateSchema = z
  .object({
    tier: z.enum(SIZE_TIERS),
    /** Lado mayor máximo en cm para pertenecer a este tamaño. null = sin límite (el último). */
    max_cm: z.number().positive().max(300).nullable(),
    /** Rango de precio de este tamaño. null = se cotiza por sesión. */
    min: z.number().nonnegative().nullable(),
    max: z.number().nonnegative().nullable(),
    hours_min: z.number().positive().max(200),
    hours_max: z.number().positive().max(200),
  })
  .refine((t) => (t.min == null) === (t.max == null), { message: 'Captura mínimo y máximo, o deja ambos vacíos.' })
  .refine((t) => t.min == null || t.max == null || t.max >= t.min, { message: 'El máximo debe ser mayor o igual al mínimo.' })
  .refine((t) => t.hours_max >= t.hours_min, { message: 'Las horas máximas deben ser mayores o iguales a las mínimas.' });

export const pricingConfigSchema = z.object({
  currency: z.string().length(3).default('MXN'),
  minimum_price: z.number().nonnegative().nullable().default(null),
  rounding: z.number().int().positive().max(10000).default(100),
  size_tiers: z.array(sizeTierRateSchema).max(SIZE_TIERS.length).default([]),
  complexity: z.record(z.enum(COMPLEXITIES), multiplier).default({ minimal: 1, intermediate: 1, detailed: 1, high: 1 }),
  color: z.record(z.enum(COLOR_MODES), multiplier).default({ black_grey: 1, blackwork: 1, full_color: 1 }),
  zone: z.partialRecord(z.enum(BODY_ZONES), multiplier).default({}),
  style: z.record(z.string(), multiplier).default({}),
  artist: z.record(z.string(), multiplier).default({}),
  /** Precio de una sesión completa y sus horas: para piezas que se cobran por sesión. */
  session_rate: z.number().positive().nullable().default(null),
  session_hours: z.number().positive().max(12).nullable().default(null),
});

export type PricingConfig = z.infer<typeof pricingConfigSchema>;
export type SizeTierRate = z.infer<typeof sizeTierRateSchema>;

export const EMPTY_PRICING: PricingConfig = pricingConfigSchema.parse({});

export interface QuoteInput {
  styleId: string | null;
  zone: BodyZone;
  size: SizeTier;
  widthCm?: number | null;
  heightCm?: number | null;
  complexity: Complexity;
  color: ColorMode;
  artistId: string | null;
}

export interface QuoteFactor {
  label: string;
  value: string;
  multiplier: number;
}

export type QuoteEstimate =
  | { kind: 'unconfigured' }
  | {
      kind: 'estimate';
      tier: SizeTier;
      tierFromCm: boolean;
      currency: string;
      /** null cuando la pieza se cotiza solo por sesión y no hay tarifa por sesión. */
      min: number | null;
      max: number | null;
      perSession: boolean;
      hoursMin: number;
      hoursMax: number;
      sessionsMin: number | null;
      sessionsMax: number | null;
      factors: QuoteFactor[];
    };

/** Tamaño según el lado mayor en centímetros. */
export function tierFromCm(config: PricingConfig, widthCm?: number | null, heightCm?: number | null): SizeTier | null {
  const lado = Math.max(widthCm ?? 0, heightCm ?? 0);
  if (!lado) return null;
  const ordenados = sortTiers(config.size_tiers);
  for (const t of ordenados) {
    if (t.max_cm == null || lado <= t.max_cm) return t.tier;
  }
  return ordenados.at(-1)?.tier ?? null;
}

function sortTiers(tiers: SizeTierRate[]) {
  return [...tiers].sort((a, b) => SIZE_TIERS.indexOf(a.tier) - SIZE_TIERS.indexOf(b.tier));
}

const redondearAbajo = (n: number, paso: number) => Math.floor(n / paso) * paso;
const redondearArriba = (n: number, paso: number) => Math.ceil(n / paso) * paso;
const medias = (n: number) => Math.max(0.5, Math.round(n * 2) / 2);

export function estimateQuote(input: QuoteInput, raw: PricingConfig, names?: { style?: string; artist?: string }): QuoteEstimate {
  const config = pricingConfigSchema.parse(raw);
  if (!config.size_tiers.length) return { kind: 'unconfigured' };

  const porCm = tierFromCm(config, input.widthCm, input.heightCm);
  const tierKey = porCm ?? input.size;
  const tier = config.size_tiers.find((t) => t.tier === tierKey);
  if (!tier) return { kind: 'unconfigured' };

  const factors: QuoteFactor[] = [];
  const add = (label: string, value: string, m: number | undefined) => {
    const multiplier = m ?? 1;
    factors.push({ label, value, multiplier });
    return multiplier;
  };

  let mult = 1;
  mult *= add('Complejidad', COMPLEXITY_LABEL[input.complexity], config.complexity[input.complexity]);
  mult *= add('Color', COLOR_LABEL[input.color], config.color[input.color]);
  mult *= add('Zona', BODY_ZONE_LABEL[input.zone], config.zone[input.zone]);
  if (input.styleId) mult *= add('Estilo', names?.style ?? 'Estilo elegido', config.style[input.styleId]);
  if (input.artistId) mult *= add('Artista', names?.artist ?? 'Artista elegido', config.artist[input.artistId]);

  // Las horas crecen con la complejidad y el color, no con la zona ni con el artista.
  const multHoras = (config.complexity[input.complexity] ?? 1) * (config.color[input.color] ?? 1);
  const hoursMin = medias(tier.hours_min * multHoras);
  const hoursMax = Math.max(hoursMin, medias(tier.hours_max * multHoras));

  const sessionsMin = config.session_hours ? Math.max(1, Math.ceil(hoursMin / config.session_hours)) : null;
  const sessionsMax = config.session_hours ? Math.max(1, Math.ceil(hoursMax / config.session_hours)) : null;

  let min: number | null = null;
  let max: number | null = null;
  let perSession = false;

  if (tier.min != null && tier.max != null) {
    min = tier.min * mult;
    max = tier.max * mult;
  } else if (config.session_rate && sessionsMin && sessionsMax) {
    perSession = true;
    const ajuste = mult / ((config.complexity[input.complexity] ?? 1) * (config.color[input.color] ?? 1));
    // Las sesiones ya reflejan complejidad y color; aquí solo pesan zona, estilo y artista.
    min = config.session_rate * sessionsMin * ajuste;
    max = config.session_rate * sessionsMax * ajuste;
  }

  if (min != null && max != null) {
    if (config.minimum_price != null) {
      min = Math.max(min, config.minimum_price);
      max = Math.max(max, config.minimum_price);
    }
    min = redondearAbajo(min, config.rounding);
    max = Math.max(min, redondearArriba(max, config.rounding));
    if (config.minimum_price != null) min = Math.max(min, config.minimum_price);
  }

  return {
    kind: 'estimate',
    tier: tierKey,
    tierFromCm: porCm != null && porCm !== input.size,
    currency: config.currency,
    min,
    max,
    perSession,
    hoursMin,
    hoursMax,
    sessionsMin,
    sessionsMax,
    factors,
  };
}

export function formatMoney(n: number, currency = 'MXN') {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
}

export function formatHours(min: number, max: number) {
  const f = (h: number) => (Number.isInteger(h) ? String(h) : h.toFixed(1).replace('.', ','));
  return min === max ? `${f(min)} h` : `${f(min)}–${f(max)} h`;
}

export { SIZE_LABEL };
