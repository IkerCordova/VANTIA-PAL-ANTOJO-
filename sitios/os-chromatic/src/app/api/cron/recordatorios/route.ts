import { NextResponse } from 'next/server';
import { getContent } from '@/lib/data/content';
import { BOOKING_SELECT, type BookingRow, notifyBooking } from '@/lib/server/notify';
import { adminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * Tarea programada: libera apartados vencidos y envía recordatorios N horas antes de cada
 * cita confirmada. Cada aviso se registra una sola vez. vercel.json la corre a diario
 * (límite del plan Hobby); con Pro o un cron externo puede correr cada hora sin cambiar nada.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const db = adminClient();
  if (!db) return NextResponse.json({ error: 'Sin base de datos' }, { status: 503 });

  const { data: expired } = await db.rpc('expire_holds');
  const { settings } = await getContent();
  const hours = [...settings.reminder_hours].sort((a, b) => b - a);
  const now = Date.now();
  const horizon = new Date(now + (hours[0] ?? 0) * 3_600_000).toISOString();

  const { data } = await db.from('bookings').select(BOOKING_SELECT).in('status', ['confirmed', 'rescheduled']).gt('starts_at', new Date(now).toISOString()).lte('starts_at', horizon);
  let sent = 0;
  for (const b of (data ?? []) as unknown as BookingRow[]) {
    const left = (Date.parse(b.starts_at) - now) / 3_600_000;
    // El recordatorio más cercano que ya corresponde (p. ej. 24 h si faltan 20 h).
    const due = hours.filter((h) => left <= h).sort((a, b2) => a - b2)[0];
    if (due == null) continue;
    const kind = `reminder_${due}h`;
    const { error } = await db.from('booking_notifications').insert({ booking_id: b.id, kind });
    if (error) continue; // ya enviado
    const ok = await notifyBooking(b, 'reminder');
    if (ok) sent++;
    else await db.from('booking_notifications').delete().eq('booking_id', b.id).eq('kind', kind);
  }
  return NextResponse.json({ expired: expired ?? 0, reminders: sent });
}
