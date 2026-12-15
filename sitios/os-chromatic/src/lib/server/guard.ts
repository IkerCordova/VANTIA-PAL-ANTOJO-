import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { adminClient } from '../supabase/admin';

export type ActionError = {
  ok: false;
  code: 'validation' | 'rate_limited' | 'not_configured' | 'slot_taken' | 'unavailable' | 'spam' | 'server';
  message: string;
  fields?: Record<string, string>;
};
export type ActionResult<T> = ({ ok: true } & T) | ActionError;

export const NOT_CONFIGURED: ActionError = {
  ok: false,
  code: 'not_configured',
  message: 'El sistema de solicitudes todavía no está conectado. Escríbenos por WhatsApp o Instagram y te atendemos ahí.',
};

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'desconocida';
}

/** La IP nunca se guarda en claro: solo su huella con sal. */
function fingerprint(ip: string) {
  return createHash('sha256')
    .update(`${process.env.RATE_LIMIT_SALT ?? 'os-chromatic'}:${ip}`)
    .digest('hex')
    .slice(0, 32);
}

const memory = new Map<string, { n: number; until: number }>();

/** Límite de solicitudes por IP y tipo de formulario. En producción vive en Postgres. */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${fingerprint(await clientIp())}`;
  const db = adminClient();
  if (db) {
    const { data, error } = await db.rpc('rate_limit_hit', { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
    if (!error) return Boolean(data);
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.until < now) {
    memory.set(key, { n: 1, until: now + windowSeconds * 1000 });
    return true;
  }
  entry.n += 1;
  return entry.n <= limit;
}

/** Cloudflare Turnstile, si está configurado. */
export async function verifyHuman(token: string | null | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, remoteip: await clientIp() }),
    });
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

/** Campo trampa: los humanos no lo ven; si trae algo, es un bot. Y nadie llena un formulario en menos de 2 s. */
export function looksLikeBot(trap: string | undefined, startedAt: number | undefined) {
  if (trap) return true;
  if (startedAt && Date.now() - startedAt < 2000) return true;
  return false;
}
