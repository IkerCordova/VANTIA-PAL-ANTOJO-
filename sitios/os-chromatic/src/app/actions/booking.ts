'use server';

import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/env';
import { bookingContext, depositFor, isOpenSlot } from '@/lib/server/booking';
import { type ActionResult, NOT_CONFIGURED, looksLikeBot, rateLimit, verifyHuman } from '@/lib/server/guard';
import { BOOKING_SELECT, type BookingRow, bookingById, notifyBooking } from '@/lib/server/notify';
import { createDepositCheckout, stripeConfigured } from '@/lib/server/stripe';
import { adminClient } from '@/lib/supabase/admin';
import { bookingSchema, fieldErrors } from '@/lib/validation';

type Created = { code: string; token: string; redirect: string | null; emailed: boolean };

export async function createBooking(input: unknown, meta: { trap?: string; startedAt?: number; turnstile?: string }): Promise<ActionResult<Created>> {
  if (looksLikeBot(meta.trap, meta.startedAt)) return { ok: false, code: 'spam', message: 'No pudimos procesar la solicitud. Recarga la página e intenta de nuevo.' };
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: 'validation', message: 'Revisa los campos marcados.', fields: fieldErrors(parsed.error) };
  if (!(await rateLimit('booking', 5, 3600))) return { ok: false, code: 'rate_limited', message: 'Recibimos varias solicitudes desde tu conexión. Intenta de nuevo en una hora o escríbenos por WhatsApp.' };
  if (!(await verifyHuman(meta.turnstile))) return { ok: false, code: 'spam', message: 'No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.' };

  const q = parsed.data;
  const ctx = await bookingContext(q.artistId, q.serviceId, q.locationId);
  if (!ctx) return { ok: false, code: 'validation', message: 'Esa combinación de artista, servicio y sede ya no está disponible. Recarga la página.' };
  const s = ctx.settings;
  if (!s.booking_enabled) return { ok: false, code: 'unavailable', message: 'La agenda en línea está cerrada por ahora. Escríbenos por WhatsApp para agendar.' };
  const db = adminClient();
  if (!db) return NOT_CONFIGURED;
  // Nunca se aceptan citas contra un horario que el estudio no ha confirmado.
  if (!s.schedule_confirmed) return { ok: false, code: 'unavailable', message: 'El estudio aún está confirmando sus horarios de agenda en línea. Envía tu horario preferido por WhatsApp y te confirmamos.' };

  const start = Date.parse(q.startsAt);
  if (!(await isOpenSlot(ctx, start))) return { ok: false, code: 'slot_taken', message: 'Ese horario acaba de ocuparse o ya no está disponible. Elige otro.' };
  const end = start + ctx.service.duration_minutes * 60_000;

  const { data: clientId, error: ce } = await db.rpc('upsert_client', { p_full_name: q.name, p_email: q.email, p_phone: q.phone, p_instagram: q.instagram, p_marketing: false });
  if (ce || !clientId) return { ok: false, code: 'server', message: 'No pudimos guardar tu cita. Intenta de nuevo en unos minutos.' };

  let quoteId: string | null = null;
  if (q.quoteCode) {
    const { data } = await db.from('quote_requests').select('id').eq('code', q.quoteCode).eq('client_id', clientId).maybeSingle();
    if (!data) return { ok: false, code: 'validation', message: 'Revisa el folio de cotización.', fields: { quoteCode: 'No encontramos ese folio con tu correo.' } };
    quoteId = data.id;
  }

  const deposit = depositFor(s, ctx.service);
  const online = deposit != null && stripeConfigured();
  const hold = Math.max(30, s.pending_hold_minutes);

  const { data: booked, error } = await db.rpc('book_slot', {
    p_client_id: clientId,
    p_artist_id: ctx.artist.id,
    p_service_id: ctx.service.id,
    p_location_id: ctx.location.id,
    p_starts_at: new Date(start).toISOString(),
    p_ends_at: new Date(end).toISOString(),
    p_buffer_minutes: s.buffer_minutes,
    p_timezone: ctx.location.timezone,
    p_status: online ? 'pending' : 'awaiting_approval',
    p_description: q.description || null,
    p_reference_paths: q.references,
    p_deposit_status: deposit != null ? 'pending' : 'not_required',
    p_deposit_amount: deposit,
    p_currency: s.currency,
    p_hold_minutes: hold,
    p_quote_id: quoteId,
  });
  if (error) {
    if (error.message.includes('SLOT_TAKEN')) return { ok: false, code: 'slot_taken', message: 'Alguien reservó ese horario hace un momento. Elige otro.' };
    if (error.message.includes('PAST_SLOT')) return { ok: false, code: 'slot_taken', message: 'Ese horario ya pasó. Elige otro.' };
    return { ok: false, code: 'server', message: 'No pudimos guardar tu cita. Intenta de nuevo en unos minutos.' };
  }
  const b = (await bookingById((booked as { id: string }).id)) as BookingRow;

  if (online) {
    const origin = (await headers()).get('origin') ?? SITE_URL;
    const session = await createDepositCheckout({
      bookingId: b.id,
      code: b.code,
      amount: deposit!,
      currency: s.currency,
      email: q.email,
      description: `${ctx.service.name} con ${ctx.artist.name}`,
      successUrl: `${origin}/reserva/${b.code}?t=${b.access_token}&pago=ok`,
      cancelUrl: `${origin}/reserva/${b.code}?t=${b.access_token}&pago=cancelado`,
      expiresAt: Date.now() + hold * 60_000,
    });
    if (!session) {
      await db.from('bookings').update({ status: 'cancelled', cancel_reason: 'No se pudo iniciar el pago del depósito.' }).eq('id', b.id);
      return { ok: false, code: 'server', message: 'No pudimos iniciar el pago del depósito. Intenta de nuevo o escríbenos por WhatsApp.' };
    }
    await db.from('bookings').update({ stripe_session_id: session.id }).eq('id', b.id);
    return { ok: true, code: b.code, token: b.access_token, redirect: session.url, emailed: false };
  }

  const emailed = await notifyBooking(b, 'requested', { notifyStudio: true });
  return { ok: true, code: b.code, token: b.access_token, redirect: null, emailed };
}

/** El cliente cancela desde su enlace privado, respetando la anticipación mínima. */
export async function cancelOwnBooking(code: string, token: string): Promise<ActionResult<object>> {
  if (!(await rateLimit('booking-cancel', 10, 3600))) return { ok: false, code: 'rate_limited', message: 'Demasiados intentos. Intenta más tarde.' };
  const db = adminClient();
  if (!db) return NOT_CONFIGURED;
  if (typeof code !== 'string' || typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) return { ok: false, code: 'validation', message: 'Enlace no válido.' };
  const { data } = await db.from('bookings').select(BOOKING_SELECT).eq('code', code).eq('access_token', token).maybeSingle();
  const b = data as unknown as BookingRow | null;
  if (!b) return { ok: false, code: 'validation', message: 'No encontramos esa cita.' };
  if (!['pending', 'awaiting_approval', 'confirmed', 'rescheduled'].includes(b.status)) return { ok: false, code: 'unavailable', message: 'Esta cita ya no se puede cancelar.' };
  const ctx = await bookingContext(b.artist_id, b.service_id, b.location_id);
  const notice = (ctx?.settings.min_notice_hours ?? 48) * 3_600_000;
  if (Date.parse(b.starts_at) - Date.now() < notice && b.status !== 'pending')
    return { ok: false, code: 'unavailable', message: 'Falta poco para tu cita: para cancelarla o moverla escríbenos directamente por WhatsApp.' };
  const { error } = await db.from('bookings').update({ status: 'cancelled', cancel_reason: 'Cancelada por el cliente desde su enlace.' }).eq('id', b.id);
  if (error) return { ok: false, code: 'server', message: 'No pudimos cancelar. Intenta de nuevo.' };
  await notifyBooking({ ...b, status: 'cancelled' }, 'cancelled', { notifyStudio: true, reason: 'Cancelada por el cliente.' });
  return { ok: true };
}
