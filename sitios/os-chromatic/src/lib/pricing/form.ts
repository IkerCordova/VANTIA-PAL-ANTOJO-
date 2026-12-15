import { SIZE_LABEL } from '../labels';
import { BODY_ZONES, COLOR_MODES, COMPLEXITIES, SIZE_TIERS } from '../types';
import { pricingConfigSchema, type PricingConfig } from './engine';

/**
 * Convierte el formulario de Tarifas en configuración. Lo usan el servidor (para guardar)
 * y el navegador (para la vista previa en vivo), así ambos calculan exactamente lo mismo.
 */

const num = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '')
    .trim()
    .replace(/[$\s]/g, '')
    .replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

export type PricingParse = { ok: true; config: PricingConfig } | { ok: false; errors: string[] };

export function pricingFromForm(fd: FormData, currency: string, ids: { styles: string[]; artists: string[] }): PricingParse {
  const errors: string[] = [];
  const mult = (k: string, label: string) => {
    const n = num(fd, k);
    if (n == null) return 1;
    if (Number.isNaN(n) || n < 0.1 || n > 10) {
      errors.push(`${label}: el multiplicador va de 0.1 a 10.`);
      return 1;
    }
    return n;
  };
  const size_tiers = SIZE_TIERS.filter((t) => fd.get(`tier_${t}_on`) === 'on').map((t) => ({
    tier: t,
    max_cm: num(fd, `tier_${t}_max_cm`),
    min: num(fd, `tier_${t}_min`),
    max: num(fd, `tier_${t}_max`),
    hours_min: num(fd, `tier_${t}_hmin`) ?? 0,
    hours_max: num(fd, `tier_${t}_hmax`) ?? 0,
  }));
  const raw = {
    currency,
    minimum_price: num(fd, 'minimum_price'),
    rounding: num(fd, 'rounding') ?? 100,
    size_tiers,
    complexity: Object.fromEntries(COMPLEXITIES.map((c) => [c, mult(`cx_${c}`, 'Complejidad')])),
    color: Object.fromEntries(COLOR_MODES.map((c) => [c, mult(`col_${c}`, 'Color')])),
    zone: Object.fromEntries(BODY_ZONES.map((z) => [z, mult(`zone_${z}`, 'Zona')]).filter(([, m]) => m !== 1)),
    style: Object.fromEntries(ids.styles.map((s) => [s, mult(`sty_${s}`, 'Estilo')]).filter(([, m]) => m !== 1)),
    artist: Object.fromEntries(ids.artists.map((a) => [a, mult(`art_${a}`, 'Artista')]).filter(([, m]) => m !== 1)),
    session_rate: num(fd, 'session_rate'),
    session_hours: num(fd, 'session_hours'),
  };
  if (errors.length) return { ok: false, errors: [...new Set(errors)] };
  const parsed = pricingConfigSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: [
        ...new Set(
          parsed.error.issues.map((i) => {
            const [k0, k1, k2] = i.path;
            if (k0 === 'size_tiers' && typeof k1 === 'number') {
              const name = SIZE_LABEL[size_tiers[k1]?.tier ?? 'small'];
              if (k2 === 'hours_min' || k2 === 'hours_max') return `${name}: captura las horas mínimas y máximas (más de 0).`;
              if (k2 === 'max_cm') return `${name}: “Hasta cm” debe ser mayor a 0 (o vacío en el último tamaño).`;
              return `${name}: ${humanIssue(i.message, i.code)}`;
            }
            const FIELD: Record<string, string> = { minimum_price: 'Mínimo del estudio', rounding: 'Redondeo', session_rate: 'Sesión completa', session_hours: 'Horas por sesión' };
            return `${FIELD[String(k0)] ?? String(k0 ?? '')}: ${humanIssue(i.message, i.code)}`;
          }),
        ),
      ],
    };
  }
  if ((parsed.data.session_rate == null) !== (parsed.data.session_hours == null)) return { ok: false, errors: ['Tarifa por sesión: captura el precio y las horas de una sesión, o deja ambos vacíos.'] };
  for (const t of parsed.data.size_tiers) {
    if (t.min == null && parsed.data.session_rate == null) return { ok: false, errors: ['Hay tamaños sin precio: captura su rango o una tarifa por sesión.'] };
  }
  return { ok: true, config: parsed.data };
}

function humanIssue(message: string, code: string) {
  if (code === 'invalid_type') return 'falta un número o el valor no es válido.';
  if (code === 'too_small') return 'el valor es demasiado bajo.';
  if (code === 'too_big') return 'el valor es demasiado alto.';
  return message;
}
