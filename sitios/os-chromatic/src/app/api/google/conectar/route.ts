import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/env';
import { googleAuthUrl, googleConfigured } from '@/lib/server/google';
import { sessionRole } from '@/lib/server/staff-check';

export const dynamic = 'force-dynamic';

/** Inicia la autorización de Google Calendar. Solo dueño o administración. */
export async function GET() {
  const who = await sessionRole();
  if (!who || who.role === 'artist') return NextResponse.redirect(`${SITE_URL}/admin?sin-permiso=1`);
  if (!googleConfigured()) return NextResponse.redirect(`${SITE_URL}/admin/integraciones?google=sin-config`);
  const state = randomBytes(24).toString('hex');
  const res = NextResponse.redirect(googleAuthUrl(state));
  res.cookies.set('oc_google_state', state, { httpOnly: true, secure: SITE_URL.startsWith('https'), sameSite: 'lax', path: '/api/google', maxAge: 600 });
  return res;
}
