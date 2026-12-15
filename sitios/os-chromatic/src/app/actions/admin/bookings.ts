'use server';

import { revalidatePath } from 'next/cache';
import { zonedToUtc } from '@/lib/booking/time';
import { type FormState, numOrNull, requireStaff, str, strOrNull } from '@/lib/server/admin';
import { syncGoogleEvent } from '@/lib/server/google';
import { bookingById, describeBooking, notifyBooking } from '@/lib/server/notify';
import type { BookingStatus } from '@/lib/types';

const NEXT: Record<BookingStatus, BookingStatus[]> = {
  pending: ['awaiting_approval', 'confirmed', 'cancelled'],
  awaiting_approval: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rescheduled: ['confirmed', 'completed', 'cancelled'],
  cancelled: [],
  completed: [],
};

async function after(id: string, kind: 'confirmed' | 'cancelled' | 'completed' | 'rescheduled', reason?: string) {
  const b = await bookingById(id);
  if (!b) return false;
  const sent = await notifyBooking(b, kind, { reason });
  const d = await describeBooking(b);
  await syncGoogleEvent(b, { title: d.title, where: d.where });
  revalidatePath('/admin/reservas');
  revalidatePath(`/admin/reservas/${id}`);
  revalidatePath('/admin');
  return sent;
}

export async function setBookingStatus(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireStaff();
  const id = str(fd, 'id');
  const to = str(fd, 'to') as BookingStatus;
  const reason = strOrNull(fd, 'reason');
  const { data: cur } = await db.from('bookings').select('status').eq('id', id).maybeSingle();
  if (!cur) return { ok: false, message: 'No encontramos la cita o no tienes acceso.' };
  if (!NEXT[cur.status as BookingStatus].includes(to)) return { ok: false, message: 'Ese cambio de estado no está permitido.' };
  if (to === 'cancelled' && !reason) return { ok: false, message: 'Escribe el motivo de la cancelación (se envía al cliente).' };
  const { error } = await db
    .from('bookings')
    .update({ status: to, ...(to === 'cancelled' ? { cancel_reason: reason } : {}) })
    .eq('id', id);
  if (error) return { ok: false, message: error.message.includes('bookings_no_overlap') ? 'Ese horario ya está ocupado por otra cita.' : 'No se pudo actualizar.' };
  if (to === 'awaiting_approval') {
    revalidatePath(`/admin/reservas/${id}`);
    return { ok: true, message: 'Actualizada.' };
  }
  const sent = await after(id, to as 'confirmed' | 'cancelled' | 'completed', reason ?? undefined);
  return { ok: true, message: sent ? 'Actualizada y notificada al cliente.' : 'Actualizada. (El correo no está configurado: avisa al cliente por WhatsApp.)' };
}

export async function rescheduleBooking(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireStaff();
  const id = str(fd, 'id');
  const date = str(fd, 'date');
  const time = str(fd, 'time');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { ok: false, message: 'Elige fecha y hora.' };
  const { data: b } = await db.from('bookings').select('starts_at, ends_at, timezone').eq('id', id).maybeSingle();
  if (!b) return { ok: false, message: 'No encontramos la cita.' };
  const start = zonedToUtc(date, time, b.timezone);
  if (start < Date.now()) return { ok: false, message: 'Esa fecha ya pasó.' };
  const length = Date.parse(b.ends_at) - Date.parse(b.starts_at);
  const { error } = await db.rpc('reschedule_booking', { p_booking_id: id, p_starts_at: new Date(start).toISOString(), p_ends_at: new Date(start + length).toISOString() });
  if (error) return { ok: false, message: error.message.includes('SLOT_TAKEN') ? 'Ese horario se encima con otra cita del artista (incluido el margen).' : 'No se pudo reprogramar.' };
  const sent = await after(id, 'rescheduled');
  return { ok: true, message: sent ? 'Reprogramada y notificada.' : 'Reprogramada. (Sin correo configurado: avisa al cliente.)' };
}

export async function saveBookingNotes(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireStaff();
  const id = str(fd, 'id');
  const { error } = await db.from('bookings').update({ internal_notes: strOrNull(fd, 'internal_notes'), price: numOrNull(fd, 'price') }).eq('id', id);
  if (error) return { ok: false, message: 'No se pudo guardar.' };
  revalidatePath(`/admin/reservas/${id}`);
  return { ok: true, message: 'Guardado.' };
}

export async function setDeposit(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireStaff();
  const id = str(fd, 'id');
  const to = str(fd, 'deposit');
  if (!['pending', 'paid', 'waived', 'refunded', 'not_required'].includes(to)) return { ok: false, message: 'Estado inválido.' };
  const { data: cur } = await db.from('bookings').select('status').eq('id', id).maybeSingle();
  const { error } = await db
    .from('bookings')
    .update({ deposit_status: to, ...(cur?.status === 'pending' && (to === 'paid' || to === 'waived') ? { status: 'awaiting_approval' } : {}) })
    .eq('id', id);
  if (error) return { ok: false, message: 'No se pudo actualizar.' };
  revalidatePath(`/admin/reservas/${id}`);
  return { ok: true, message: 'Depósito actualizado.' };
}
