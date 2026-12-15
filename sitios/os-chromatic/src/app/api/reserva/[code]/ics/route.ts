import { type NextRequest } from 'next/server';
import { BOOKING_SELECT, type BookingRow, describeBooking } from '@/lib/server/notify';
import { adminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const token = req.nextUrl.searchParams.get('t') ?? '';
  const db = adminClient();
  if (!db || !/^[a-f0-9]{48}$/.test(token)) return new Response('No encontrado', { status: 404 });
  const { data } = await db.from('bookings').select(BOOKING_SELECT).eq('code', code).eq('access_token', token).maybeSingle();
  if (!data) return new Response('No encontrado', { status: 404 });
  const { ics } = await describeBooking(data as unknown as BookingRow);
  return new Response(ics, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${code}.ics"`, 'Cache-Control': 'no-store' },
  });
}
