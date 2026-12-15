import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { SITE_URL } from '@/lib/env';
import { adminClient } from '@/lib/supabase/admin';
import { exchangeGoogleCode, googleConfigured } from '@/lib/server/google';
import { sessionRole } from '@/lib/server/staff-check';

export const dynamic = 'force-dynamic';

const back = (status: string) => {
  const res = NextResponse.redirect(`${SITE_URL}/admin/integraciones?google=${status}`);
  res.cookies.delete({ name: 'oc_google_state', path: '/api/google' });
  return res;
};

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const state = url.searchParams.get('state') ?? '';
  const cookie = req.cookies.get('oc_google_state')?.value ?? '';
  if (!state || state.length !== cookie.length || !timingSafeEqual(Buffer.from(state), Buffer.from(cookie))) return back('estado-invalido');
  if (url.searchParams.get('error')) return back('cancelado');

  const who = await sessionRole();
  if (!who || who.role === 'artist') return back('sin-permiso');
  const db = adminClient();
  if (!db || !googleConfigured()) return back('sin-config');

  const code = url.searchParams.get('code');
  const tokens = code ? await exchangeGoogleCode(code) : null;
  if (!tokens) return back('error');

  await db.from('integrations').delete().eq('provider', 'google_calendar').is('artist_id', null);
  const { error } = await db.from('integrations').insert({ provider: 'google_calendar', artist_id: null, account_email: tokens.email, calendar_id: 'primary', refresh_token: tokens.refreshToken });
  return back(error ? 'error' : 'ok');
}
