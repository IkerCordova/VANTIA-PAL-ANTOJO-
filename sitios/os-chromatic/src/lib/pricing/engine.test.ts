import { describe, expect, it } from 'vitest';
import { EMPTY_PRICING, estimateQuote, pricingConfigSchema, tierFromCm, type QuoteInput } from './engine';

// Tarifas de PRUEBA: no son precios del estudio. Los reales se capturan en el panel.
const config = pricingConfigSchema.parse({
  minimum_price: 1000,
  rounding: 100,
  size_tiers: [
    { tier: 'small', max_cm: 10, min: 1000, max: 1800, hours_min: 1, hours_max: 2 },
    { tier: 'medium', max_cm: 20, min: 2000, max: 3500, hours_min: 2, hours_max: 4 },
    { tier: 'large', max_cm: 35, min: 4000, max: 7000, hours_min: 4, hours_max: 7 },
    { tier: 'xlarge', max_cm: null, min: null, max: null, hours_min: 8, hours_max: 20 },
  ],
  complexity: { minimal: 0.9, intermediate: 1, detailed: 1.2, high: 1.45 },
  color: { black_grey: 1, blackwork: 1, full_color: 1.2 },
  zone: { ribs: 1.15, neck: 1.1 },
  style: { 'neo-traditional': 1.1 },
  artist: {},
  session_rate: 6000,
  session_hours: 6,
});

const input: QuoteInput = { styleId: null, zone: 'arm', size: 'medium', complexity: 'intermediate', color: 'black_grey', artistId: null };

describe('motor de cotización', () => {
  it('sin tarifas no estima nada', () => {
    expect(estimateQuote(input, EMPTY_PRICING)).toEqual({ kind: 'unconfigured' });
  });

  it('usa la tarifa del tamaño tal cual con multiplicadores neutros', () => {
    const r = estimateQuote(input, config);
    expect(r.kind).toBe('estimate');
    if (r.kind !== 'estimate') return;
    expect([r.min, r.max]).toEqual([2000, 3500]);
    expect([r.hoursMin, r.hoursMax]).toEqual([2, 4]);
  });

  it('aplica complejidad, color, zona y estilo y redondea hacia afuera', () => {
    const r = estimateQuote({ ...input, complexity: 'detailed', color: 'full_color', zone: 'ribs', styleId: 'neo-traditional' }, config);
    if (r.kind !== 'estimate') throw new Error();
    const m = 1.2 * 1.2 * 1.15 * 1.1;
    expect(r.min).toBe(Math.floor((2000 * m) / 100) * 100);
    expect(r.max).toBe(Math.ceil((3500 * m) / 100) * 100);
    expect(r.factors.map((f) => f.label)).toEqual(['Complejidad', 'Color', 'Zona', 'Estilo']);
  });

  it('nunca baja del mínimo del estudio', () => {
    const r = estimateQuote({ ...input, size: 'small', complexity: 'minimal' }, config);
    if (r.kind !== 'estimate') throw new Error();
    expect(r.min).toBe(1000);
  });

  it('los centímetros mandan sobre el tamaño elegido', () => {
    expect(tierFromCm(config, 8, 6)).toBe('small');
    expect(tierFromCm(config, 12, 30)).toBe('large');
    expect(tierFromCm(config, 50, 20)).toBe('xlarge');
    const r = estimateQuote({ ...input, size: 'small', widthCm: 15, heightCm: 18 }, config);
    if (r.kind !== 'estimate') throw new Error();
    expect(r.tier).toBe('medium');
    expect(r.tierFromCm).toBe(true);
  });

  it('las piezas extra grandes se cotizan por sesión', () => {
    const r = estimateQuote({ ...input, size: 'xlarge' }, config);
    if (r.kind !== 'estimate') throw new Error();
    expect(r.perSession).toBe(true);
    expect([r.sessionsMin, r.sessionsMax]).toEqual([2, 4]);
    expect([r.min, r.max]).toEqual([12000, 24000]);
  });

  it('sin tarifa por sesión, la pieza extra grande queda a cotizar', () => {
    const r = estimateQuote({ ...input, size: 'xlarge' }, { ...config, session_rate: null });
    if (r.kind !== 'estimate') throw new Error();
    expect(r.min).toBeNull();
    expect(r.hoursMax).toBe(20);
  });

  it('rechaza configuraciones incoherentes', () => {
    expect(() => pricingConfigSchema.parse({ size_tiers: [{ tier: 'small', max_cm: 10, min: 2000, max: 1000, hours_min: 1, hours_max: 2 }] })).toThrow();
  });
});
