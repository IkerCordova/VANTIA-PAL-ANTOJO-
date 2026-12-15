import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Stripe vía REST, sin SDK: solo Checkout para depósitos y verificación de webhooks. */

export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

export async function createDepositCheckout(o: {
  bookingId: string;
  code: string;
  amount: number;
  currency: string;
  email: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  expiresAt: number;
}): Promise<{ id: string; url: string } | null> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const body = new URLSearchParams({
    mode: 'payment',
    customer_email: o.email,
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
    expires_at: String(Math.floor(o.expiresAt / 1000)),
    client_reference_id: o.bookingId,
    'metadata[booking_id]': o.bookingId,
    'metadata[code]': o.code,
    'payment_intent_data[metadata][booking_id]': o.bookingId,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': o.currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(Math.round(o.amount * 100)),
    'line_items[0][price_data][product_data][name]': `Depósito · ${o.code}`,
    'line_items[0][price_data][product_data][description]': o.description.slice(0, 300),
  });
  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `deposit-${o.bookingId}` },
      body,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { id: string; url: string };
    return { id: json.id, url: json.url };
  } catch {
    return null;
  }
}

/** Verifica la firma `Stripe-Signature` (v1) con tolerancia de 5 minutos. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string | undefined, toleranceSec = 300): boolean {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=') as [string, string]).filter(([k]) => k === 't')) as { t?: string };
  const t = Number(parts.t);
  const signatures = header
    .split(',')
    .filter((kv) => kv.startsWith('v1='))
    .map((kv) => kv.slice(3));
  if (!t || !signatures.length || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex');
  return signatures.some((sig) => sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected)));
}
