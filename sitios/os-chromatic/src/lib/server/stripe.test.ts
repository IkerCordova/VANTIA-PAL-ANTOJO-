import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyStripeSignature } from './stripe';

const secret = 'whsec_test';
const sign = (payload: string, t: number, key = secret) => `t=${t},v1=${createHmac('sha256', key).update(`${t}.${payload}`).digest('hex')}`;

describe('verifyStripeSignature', () => {
  const payload = JSON.stringify({ type: 'checkout.session.completed' });
  const now = Math.floor(Date.now() / 1000);
  it('acepta una firma válida y reciente', () => expect(verifyStripeSignature(payload, sign(payload, now), secret)).toBe(true));
  it('rechaza otra clave', () => expect(verifyStripeSignature(payload, sign(payload, now, 'otra'), secret)).toBe(false));
  it('rechaza un cuerpo alterado', () => expect(verifyStripeSignature(payload + ' ', sign(payload, now), secret)).toBe(false));
  it('rechaza firmas viejas (repetición)', () => expect(verifyStripeSignature(payload, sign(payload, now - 3600), secret)).toBe(false));
  it('rechaza sin encabezado o sin secreto', () => {
    expect(verifyStripeSignature(payload, null, secret)).toBe(false);
    expect(verifyStripeSignature(payload, sign(payload, now), undefined)).toBe(false);
  });
});
