import { describe, expect, it } from 'vitest';
import { estimateQuote } from './engine';
import { pricingFromForm } from './form';

const ids = { styles: ['realismo'], artists: ['a1'] };
const form = (entries: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
};

describe('pricingFromForm', () => {
  it('sin tamaños activos produce una configuración vacía (cotización a mano)', () => {
    const r = pricingFromForm(form({ rounding: '100' }), 'MXN', ids);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.config.size_tiers).toEqual([]);
      expect(estimateQuote({ styleId: null, zone: 'arm', size: 'small', complexity: 'minimal', color: 'black_grey', artistId: null }, r.config).kind).toBe('unconfigured');
    }
  });

  it('lee tamaños, multiplicadores y omite los neutros', () => {
    const r = pricingFromForm(
      form({ tier_small_on: 'on', tier_small_max_cm: '8', tier_small_min: '$1,200', tier_small_max: '2000', tier_small_hmin: '1', tier_small_hmax: '2', cx_high: '1,5', zone_ribs: '1.2', zone_arm: '1', sty_realismo: '1.1', rounding: '100' }),
      'MXN',
      ids,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.config.size_tiers[0]).toMatchObject({ tier: 'small', max_cm: 8, max: 2000, hours_min: 1 });
    expect(r.config.complexity.high).toBe(1.5);
    expect(r.config.zone).toEqual({ ribs: 1.2 });
    expect(r.config.style).toEqual({ realismo: 1.1 });
  });

  it('rechaza multiplicadores fuera de rango y tamaños sin precio ni sesión', () => {
    const malo = pricingFromForm(form({ cx_high: '25' }), 'MXN', ids);
    expect(malo.ok).toBe(false);
    const sinPrecio = pricingFromForm(form({ tier_xlarge_on: 'on', tier_xlarge_hmin: '6', tier_xlarge_hmax: '12' }), 'MXN', ids);
    expect(sinPrecio.ok).toBe(false);
    if (!sinPrecio.ok) expect(sinPrecio.errors[0]).toMatch(/sesión/);
    const sinHoras = pricingFromForm(form({ tier_large_on: 'on', tier_large_min: '5000', tier_large_max: '8000' }), 'MXN', ids);
    expect(sinHoras.ok).toBe(false);
    if (!sinHoras.ok) expect(sinHoras.errors.join(' ')).toMatch(/Grande: captura las horas/);
  });
});
