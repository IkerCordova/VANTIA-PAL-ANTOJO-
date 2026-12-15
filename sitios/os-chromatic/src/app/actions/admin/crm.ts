'use server';

import { revalidatePath } from 'next/cache';
import { type FormState, lines, numOrNull, requireRole, requireStaff, str, strOrNull } from '@/lib/server/admin';
import { QUOTE_STATUSES } from '@/lib/types';

export async function updateQuote(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireStaff();
  const id = str(fd, 'id');
  const status = str(fd, 'status');
  if (!(QUOTE_STATUSES as readonly string[]).includes(status)) return { ok: false, message: 'Estado inválido.' };
  const { error } = await db.from('quote_requests').update({ status, final_price: numOrNull(fd, 'final_price'), studio_notes: strOrNull(fd, 'studio_notes') }).eq('id', id);
  if (error) return { ok: false, message: 'No se pudo guardar.' };
  revalidatePath(`/admin/cotizaciones/${id}`);
  revalidatePath('/admin/cotizaciones');
  return { ok: true, message: 'Guardado.' };
}

export async function updateClient(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = str(fd, 'id');
  const name = str(fd, 'full_name');
  if (name.length < 2) return { ok: false, message: 'Escribe el nombre.' };
  const { error } = await db
    .from('clients')
    .update({ full_name: name, phone: strOrNull(fd, 'phone'), instagram: strOrNull(fd, 'instagram')?.replace(/^@/, '') ?? null, notes: strOrNull(fd, 'notes'), tags: lines(fd, 'tags').flatMap((l) => l.split(',')).map((t) => t.trim()).filter(Boolean) })
    .eq('id', id);
  if (error) return { ok: false, message: 'No se pudo guardar.' };
  revalidatePath(`/admin/clientes/${id}`);
  return { ok: true, message: 'Guardado.' };
}

export async function setMessageStatus(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const status = str(fd, 'status');
  if (!['new', 'read', 'archived'].includes(status)) return { ok: false, message: 'Estado inválido.' };
  const { error } = await db.from('contact_messages').update({ status }).eq('id', str(fd, 'id'));
  if (error) return { ok: false, message: 'No se pudo actualizar.' };
  revalidatePath('/admin/mensajes');
  return { ok: true };
}
