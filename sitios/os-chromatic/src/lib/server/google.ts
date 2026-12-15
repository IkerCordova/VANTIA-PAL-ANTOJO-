import 'server-only';
import { SITE_URL } from '@/lib/env';
import { adminClient } from '@/lib/supabase/admin';
import type { BookingRow } from './notify';

/**
 * Google Calendar (opcional): el estudio conecta su cuenta una vez y cada cita
 * confirmada o reprogramada se crea o actualiza en su calendario; las canceladas se borran.
 */

const SCOPE = 'https://www.googleapis.com/auth/calendar.events openid email';
export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const redirectUri = () => `${SITE_URL}/api/google/callback`;

export function googleAuthUrl(state: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function exchangeGoogleCode(code: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: 'authorization_code' }),
  });
  if (!res.ok) return null;
  const t = (await res.json()) as { refresh_token?: string; id_token?: string };
  let email: string | null = null;
  try {
    email = t.id_token ? (JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url').toString()) as { email?: string }).email ?? null : null;
  } catch {}
  return t.refresh_token ? { refreshToken: t.refresh_token, email } : null;
}

export async function googleConnection() {
  const db = adminClient();
  if (!db || !googleConfigured()) return null;
  const { data } = await db.from('integrations').select('id, account_email, calendar_id, refresh_token').eq('provider', 'google_calendar').is('artist_id', null).maybeSingle();
  return data?.refresh_token ? data : null;
}

async function accessToken(refreshToken: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: refreshToken, grant_type: 'refresh_token' }),
  });
  if (!res.ok) return null;
  return ((await res.json()) as { access_token: string }).access_token;
}

/** Refleja la cita en el calendario del estudio. Nunca interrumpe la operación si Google falla. */
export async function syncGoogleEvent(b: BookingRow & { google_event_id?: string | null }, detail: { title: string; where: string }) {
  try {
    const conn = await googleConnection();
    const db = adminClient();
    if (!conn || !db) return;
    const token = await accessToken(conn.refresh_token!);
    if (!token) return;
    const cal = encodeURIComponent(conn.calendar_id || 'primary');
    const { data: row } = await db.from('bookings').select('google_event_id').eq('id', b.id).maybeSingle();
    const eventId = row?.google_event_id as string | null;
    const base = `https://www.googleapis.com/calendar/v3/calendars/${cal}/events`;
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    if (b.status === 'cancelled') {
      if (eventId) await fetch(`${base}/${eventId}`, { method: 'DELETE', headers });
      await db.from('bookings').update({ google_event_id: null }).eq('id', b.id);
      return;
    }
    if (!['confirmed', 'rescheduled'].includes(b.status)) return;
    const body = JSON.stringify({
      summary: `${detail.title} · ${b.clients?.full_name ?? ''}`.trim(),
      description: `Folio ${b.code}\n${b.clients?.email ?? ''} ${b.clients?.phone ?? ''}\n${b.description ?? ''}\n${SITE_URL}/admin/reservas/${b.id}`,
      location: detail.where,
      start: { dateTime: b.starts_at, timeZone: b.timezone },
      end: { dateTime: b.ends_at, timeZone: b.timezone },
    });
    const res = await fetch(eventId ? `${base}/${eventId}` : base, { method: eventId ? 'PUT' : 'POST', headers, body });
    if (res.ok && !eventId) {
      const ev = (await res.json()) as { id: string };
      await db.from('bookings').update({ google_event_id: ev.id }).eq('id', b.id);
    }
  } catch {
    // Google es un espejo opcional: la agenda de la base sigue siendo la fuente de verdad.
  }
}
