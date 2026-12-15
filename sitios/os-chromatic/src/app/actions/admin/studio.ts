'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { zonedToUtc, addDays } from '@/lib/booking/time';
import { pricingFromForm } from '@/lib/pricing/form';
import { adminClient } from '@/lib/supabase/admin';
import { bool, dbError, isAdminRole, list, numOrNull, refreshContent, requireRole, requireStaff, str, strOrNull, type FormState } from '@/lib/server/admin';
import { slugify } from '@/lib/slug';
import { SITE_URL } from '@/lib/env';
import { STAFF_ROLES, type WeeklyHours } from '@/lib/types';
import { TIMEZONES } from '@/lib/timezones';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ── Horario semanal por artista y sede ──────────────────────────────── */

function weeklyRanges(fd: FormData, prefix = 'd') {
  const rows: { weekday: number; start_time: string; end_time: string }[] = [];
  const errors: string[] = [];
  const names = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  for (let d = 0; d < 7; d++) {
    const ranges = [1, 2]
      .map((n) => [str(fd, `${prefix}${d}_s${n}`), str(fd, `${prefix}${d}_e${n}`)] as const)
      .filter(([s, e]) => s || e);
    for (const [s, e] of ranges) {
      if (!HHMM.test(s) || !HHMM.test(e)) errors.push(`El ${names[d]} tiene un horario incompleto.`);
      else if (e <= s) errors.push(`El ${names[d]}: la hora de salida debe ser después de la de entrada.`);
      else rows.push({ weekday: d, start_time: s, end_time: e });
    }
    const day = rows.filter((r) => r.weekday === d).sort((a, b) => a.start_time.localeCompare(b.start_time));
    if (day.length === 2 && day[1].start_time < day[0].end_time) errors.push(`El ${names[d]} tiene dos turnos que se enciman.`);
  }
  return { rows, errors };
}

export async function saveSchedule(_: FormState, fd: FormData): Promise<FormState> {
  const { db, staff } = await requireStaff();
  if (!staff) return { ok: false, message: 'Sin acceso.' };
  const artistId = str(fd, 'artist_id');
  const locationId = str(fd, 'location_id');
  if (!isAdminRole(staff.role) && artistId !== staff.artistId) return { ok: false, message: 'Solo puedes editar tu propio horario.' };
  const { rows, errors } = weeklyRanges(fd);
  if (errors.length) return { ok: false, message: 'Revisa el horario.', errors: Object.fromEntries(errors.map((e, i) => [String(i), e])) };

  const { data: old } = await db.from('artist_schedules').select('id').eq('artist_id', artistId).eq('location_id', locationId);
  if (rows.length) {
    const { error } = await db.from('artist_schedules').insert(rows.map((r) => ({ ...r, artist_id: artistId, location_id: locationId })));
    if (error) return dbError(error.message);
  }
  if (old?.length) {
    const { error } = await db.from('artist_schedules').delete().in('id', old.map((o) => o.id));
    if (error) return dbError(error.message);
  }
  refreshContent('/admin/horarios', '/reservar');
  return { ok: true, message: rows.length ? 'Horario guardado. La disponibilidad pública ya lo usa.' : 'Horario vacío: no se podrá reservar en esta sede.' };
}

export async function setScheduleConfirmed(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const value = str(fd, 'value') === 'true';
  const { error } = await db.from('settings').update({ schedule_confirmed: value }).eq('id', 1);
  if (error) return dbError(error.message);
  refreshContent('/admin/horarios', '/reservar', '/admin');
  return { ok: true, message: value ? 'Reservas en línea activas con este horario.' : 'Reservas en línea en pausa: el sitio ofrece WhatsApp.' };
}

/* ── Bloqueos (vacaciones, convenciones, días libres) ────────────────── */

export async function addTimeOff(_: FormState, fd: FormData): Promise<FormState> {
  const { db, staff, user } = await requireStaff();
  if (!staff) return { ok: false, message: 'Sin acceso.' };
  const artistId = strOrNull(fd, 'artist_id');
  if (!isAdminRole(staff.role) && artistId !== staff.artistId) return { ok: false, message: 'Solo puedes bloquear tu propia agenda.' };
  const locationId = strOrNull(fd, 'location_id');
  const fromDate = str(fd, 'from_date');
  const toDate = str(fd, 'to_date') || fromDate;
  const fromTime = str(fd, 'from_time');
  const toTime = str(fd, 'to_time');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) return { ok: false, message: 'Elige las fechas.' };
  if ((fromTime && !HHMM.test(fromTime)) || (toTime && !HHMM.test(toTime))) return { ok: false, message: 'Hora inválida.' };

  let tz = 'America/Mazatlan';
  const { data: locs } = await db.from('locations').select('id, timezone').order('sort');
  tz = (locationId ? locs?.find((l) => l.id === locationId)?.timezone : locs?.[0]?.timezone) ?? tz;

  const start = zonedToUtc(fromDate, fromTime || '00:00', tz);
  const end = toTime ? zonedToUtc(toDate, toTime, tz) : zonedToUtc(addDays(toDate, 1), '00:00', tz);
  if (end <= start) return { ok: false, message: 'El fin debe ser después del inicio.' };
  if (end - start > 370 * 86400000) return { ok: false, message: 'Un bloqueo no puede durar más de un año.' };

  const { error } = await db.from('time_off').insert({ artist_id: artistId, location_id: locationId, starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString(), reason: strOrNull(fd, 'reason'), created_by: user.id });
  if (error) return dbError(error.message);

  const { count } = await db
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .in('status', ['pending', 'awaiting_approval', 'confirmed', 'rescheduled'])
    .lt('starts_at', new Date(end).toISOString())
    .gt('ends_at', new Date(start).toISOString())
    .match(artistId ? { artist_id: artistId } : {});
  revalidatePath('/admin/horarios');
  return { ok: true, message: count ? `Bloqueo guardado. Ojo: ya hay ${count} cita(s) en esas fechas; reprográmalas desde Reservas.` : 'Bloqueo guardado.' };
}

/* ── Ajustes del estudio ─────────────────────────────────────────────── */

const url = z.union([z.literal(''), z.url({ protocol: /^https$/, message: 'Usa un enlace https://' })]).transform((v) => v || null);
const text = (max: number) => z.string().trim().max(max).transform((v) => v || null);

const identity = z.object({
  brand_name: z.string().trim().min(2).max(80),
  studio_name: text(120),
  tagline: z.string().trim().max(200),
  description: z.string().trim().max(1200),
  email: z.union([z.literal(''), z.email({ message: 'Correo inválido.' })]).transform((v) => v || null),
  phone: text(40),
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => !v || /^[0-9]{12,15}$/.test(v), 'WhatsApp: escribe lada de país + número, p. ej. 52 311 123 4567.')
    .transform((v) => v || null),
  instagram_url: url,
  tiktok_url: url,
  facebook_url: url,
  threads_url: url,
  hero_video_url: url,
  show_pending: z.boolean(),
});

const booking = z.object({
  booking_enabled: z.boolean(),
  min_notice_hours: z.coerce.number().int().min(0).max(720),
  max_advance_days: z.coerce.number().int().min(1).max(730),
  slot_interval_minutes: z.coerce.number().int().min(15).max(240),
  buffer_minutes: z.coerce.number().int().min(0).max(240),
  pending_hold_minutes: z.coerce.number().int().min(10).max(2880),
  reminder_hours: z.array(z.coerce.number().int().min(1).max(336)).max(4),
  deposit_required: z.boolean(),
  deposit_type: z.enum(['fixed', 'percent']),
  deposit_amount: z.number().min(0).max(1000000).nullable(),
});

const policies = z.object({
  cancellation_policy: text(2000),
  payment_methods: text(600),
  touch_up_policy: text(1200),
  quotes_enabled: z.boolean(),
  show_estimates: z.boolean(),
});

function issues(e: z.ZodError): FormState {
  return { ok: false, message: 'Revisa los campos marcados.', errors: Object.fromEntries(e.issues.map((i) => [String(i.path[0] ?? 'form'), i.message])) };
}

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const section = str(fd, 'section');
  let patch: Record<string, unknown>;
  if (section === 'identity') {
    const r = identity.safeParse({
      brand_name: str(fd, 'brand_name'),
      studio_name: str(fd, 'studio_name'),
      tagline: str(fd, 'tagline'),
      description: str(fd, 'description'),
      email: str(fd, 'email'),
      phone: str(fd, 'phone'),
      whatsapp: str(fd, 'whatsapp'),
      instagram_url: str(fd, 'instagram_url'),
      tiktok_url: str(fd, 'tiktok_url'),
      facebook_url: str(fd, 'facebook_url'),
      threads_url: str(fd, 'threads_url'),
      hero_video_url: str(fd, 'hero_video_url'),
      show_pending: bool(fd, 'show_pending'),
    });
    if (!r.success) return issues(r.error);
    patch = r.data;
  } else if (section === 'booking') {
    const r = booking.safeParse({
      booking_enabled: bool(fd, 'booking_enabled'),
      min_notice_hours: str(fd, 'min_notice_hours'),
      max_advance_days: str(fd, 'max_advance_days'),
      slot_interval_minutes: str(fd, 'slot_interval_minutes'),
      buffer_minutes: str(fd, 'buffer_minutes'),
      pending_hold_minutes: str(fd, 'pending_hold_minutes'),
      reminder_hours: list(fd, 'reminder_hours'),
      deposit_required: bool(fd, 'deposit_required'),
      deposit_type: str(fd, 'deposit_type'),
      deposit_amount: numOrNull(fd, 'deposit_amount'),
    });
    if (!r.success) return issues(r.error);
    if (r.data.deposit_required && r.data.deposit_amount == null) return { ok: false, message: 'Si pides depósito, captura el monto (o configúralo en cada servicio).' };
    if (r.data.deposit_type === 'percent' && (r.data.deposit_amount ?? 0) > 100) return { ok: false, message: 'Un porcentaje no puede pasar de 100.' };
    patch = { ...r.data, reminder_hours: [...new Set(r.data.reminder_hours)].sort((a, b) => b - a) };
  } else if (section === 'policies') {
    const r = policies.safeParse({
      cancellation_policy: str(fd, 'cancellation_policy'),
      payment_methods: str(fd, 'payment_methods'),
      touch_up_policy: str(fd, 'touch_up_policy'),
      quotes_enabled: bool(fd, 'quotes_enabled'),
      show_estimates: bool(fd, 'show_estimates'),
    });
    if (!r.success) return issues(r.error);
    patch = r.data;
  } else if (section === 'private') {
    const email = str(fd, 'notify_email');
    if (email && !z.email().safeParse(email).success) return { ok: false, message: 'Correo inválido.' };
    const { error } = await db.from('settings_private').upsert({ id: 1, notify_email: email || null });
    if (error) return dbError(error.message);
    revalidatePath('/admin');
    return { ok: true, message: email ? 'Los avisos de nuevas solicitudes llegarán a ese correo.' : 'Sin correo de avisos.' };
  } else return { ok: false, message: 'Sección desconocida.' };

  const { error } = await db.from('settings').update(patch).eq('id', 1);
  if (error) return dbError(error.message);
  refreshContent('/', '/admin/ajustes', '/admin');
  return { ok: true, message: 'Guardado. El sitio se actualiza en unos segundos.' };
}

/* ── Sedes ───────────────────────────────────────────────────────────── */

export async function saveLocation(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  const name = str(fd, 'name');
  const city = str(fd, 'city');
  const state = str(fd, 'state');
  if (name.length < 2 || city.length < 2 || state.length < 2) return { ok: false, message: 'Nombre, ciudad y estado son obligatorios.' };
  const timezone = str(fd, 'timezone');
  if (!TIMEZONES.some((t) => t.value === timezone)) return { ok: false, message: 'Zona horaria no válida.' };
  const lat = numOrNull(fd, 'lat');
  const lng = numOrNull(fd, 'lng');
  if ((lat == null) !== (lng == null) || (lat != null && (Math.abs(lat) > 90 || Math.abs(lng!) > 180))) return { ok: false, message: 'Coordenadas: captura latitud y longitud válidas, o deja ambas vacías.' };
  const maps = str(fd, 'maps_url');
  if (maps && !/^https:\/\//.test(maps)) return { ok: false, message: 'El enlace de Maps debe empezar con https://' };

  const { rows, errors } = weeklyRanges(fd, 'h');
  if (errors.length) return { ok: false, message: 'Revisa el horario de atención.', errors: Object.fromEntries(errors.map((e, i) => [String(i), e])) };
  const hours: WeeklyHours[] | null = rows.length ? rows.map((r) => ({ weekday: r.weekday, open: r.start_time, close: r.end_time })) : null;

  const row = {
    name,
    city,
    state,
    address: strOrNull(fd, 'address'),
    maps_url: maps || null,
    lat,
    lng,
    timezone,
    phone: strOrNull(fd, 'phone'),
    hours,
    is_active: bool(fd, 'is_active'),
    sort: numOrNull(fd, 'sort') ?? 0,
  };
  const { error } = id ? await db.from('locations').update(row).eq('id', id) : await db.from('locations').insert({ ...row, slug: slugify(`${city}-${name}`) });
  if (error) return dbError(error.message);
  refreshContent('/', '/contacto', '/estudio', '/admin/ajustes');
  return { ok: true, message: id ? 'Sede guardada.' : 'Sede creada. Asígnala a los artistas y define su horario.' };
}

/* ── Tarifas ─────────────────────────────────────────────────────────── */

export async function savePricing(_: FormState, fd: FormData): Promise<FormState> {
  const { db, user } = await requireRole(['owner', 'admin']);
  const [{ data: settings }, { data: styles }, { data: artists }] = await Promise.all([
    db.from('settings').select('currency').eq('id', 1).single(),
    db.from('styles').select('id'),
    db.from('artists').select('id'),
  ]);
  const parsed = pricingFromForm(fd, settings?.currency ?? 'MXN', { styles: (styles ?? []).map((s) => s.id), artists: (artists ?? []).map((a) => a.id) });
  if (!parsed.ok) return { ok: false, message: 'Revisa las tarifas.', errors: Object.fromEntries(parsed.errors.map((e, i) => [String(i), e])) };
  const { error } = await db.from('pricing').upsert({ id: 1, config: parsed.config, updated_by: user.id, updated_at: new Date().toISOString() });
  if (error) return dbError(error.message);
  refreshContent('/cotizar', '/admin/tarifas');
  return { ok: true, message: parsed.config.size_tiers.length ? 'Tarifas guardadas. El cotizador ya muestra rangos con ellas.' : 'Guardado sin tamaños: el cotizador sigue en “cotización personalizada”.' };
}

/* ── Integraciones ───────────────────────────────────────────────────── */

export async function disconnectGoogle(): Promise<FormState> {
  await requireRole(['owner', 'admin']);
  const admin = adminClient();
  if (!admin) return { ok: false, message: 'Falta la llave de servicio.' };
  const { data } = await admin.from('integrations').select('refresh_token').eq('provider', 'google_calendar').is('artist_id', null).maybeSingle();
  if (data?.refresh_token) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(data.refresh_token)}`, { method: 'POST' }).catch(() => null);
  await admin.from('integrations').delete().eq('provider', 'google_calendar').is('artist_id', null);
  revalidatePath('/admin/integraciones');
  return { ok: true, message: 'Google Calendar desconectado.' };
}

/* ── Equipo (solo dueño) ─────────────────────────────────────────────── */

const roleSchema = z.enum(STAFF_ROLES);

async function findUserByEmail(admin: NonNullable<ReturnType<typeof adminClient>>, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function inviteStaff(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole(['owner']);
  const admin = adminClient();
  if (!admin) return { ok: false, message: 'Falta la llave de servicio.' };
  const email = str(fd, 'email').toLowerCase();
  if (!z.email().safeParse(email).success) return { ok: false, message: 'Correo inválido.' };
  const role = roleSchema.safeParse(str(fd, 'role'));
  if (!role.success) return { ok: false, message: 'Elige un rol.' };
  const artistId = strOrNull(fd, 'artist_id');
  if (role.data === 'artist' && !artistId) return { ok: false, message: 'Un artista debe estar ligado a su perfil.' };

  let userId: string | null = null;
  let invited = false;
  const existing = await findUserByEmail(admin, email);
  if (existing) userId = existing.id;
  else {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${SITE_URL}/admin/acceso` });
    if (error || !data.user) return { ok: false, message: 'No se pudo enviar la invitación. Revisa la configuración de correo de Supabase.' };
    userId = data.user.id;
    invited = true;
  }
  const { error } = await admin.from('staff').upsert({ user_id: userId, role: role.data, artist_id: artistId, display_name: strOrNull(fd, 'display_name') });
  if (error) return dbError(error.message);
  revalidatePath('/admin/equipo');
  return { ok: true, message: invited ? 'Invitación enviada: recibirá un correo para crear su contraseña.' : 'Esa cuenta ya existía: ahora tiene acceso al panel.' };
}

export async function updateStaff(_: FormState, fd: FormData): Promise<FormState> {
  const { staff: me } = await requireRole(['owner']);
  const admin = adminClient();
  if (!admin) return { ok: false, message: 'Falta la llave de servicio.' };
  const userId = str(fd, 'user_id');
  const role = roleSchema.safeParse(str(fd, 'role'));
  if (!role.success) return { ok: false, message: 'Rol inválido.' };
  const artistId = strOrNull(fd, 'artist_id');
  if (role.data === 'artist' && !artistId) return { ok: false, message: 'Un artista debe estar ligado a su perfil.' };
  if (userId === me.userId && role.data !== 'owner') {
    const { count } = await admin.from('staff').select('user_id', { count: 'exact', head: true }).eq('role', 'owner');
    if ((count ?? 0) < 2) return { ok: false, message: 'Eres el único dueño: nombra a otro antes de cambiar tu rol.' };
  }
  const { error } = await admin.from('staff').update({ role: role.data, artist_id: artistId, display_name: strOrNull(fd, 'display_name') }).eq('user_id', userId);
  if (error) return dbError(error.message);
  revalidatePath('/admin/equipo');
  return { ok: true, message: 'Actualizado.' };
}

export async function removeStaff(_: FormState, fd: FormData): Promise<FormState> {
  const { staff: me } = await requireRole(['owner']);
  const admin = adminClient();
  if (!admin) return { ok: false, message: 'Falta la llave de servicio.' };
  const userId = str(fd, 'user_id');
  if (userId === me.userId) return { ok: false, message: 'No puedes quitarte acceso a ti mismo.' };
  const { error } = await admin.from('staff').delete().eq('user_id', userId);
  if (error) return dbError(error.message);
  revalidatePath('/admin/equipo');
  return { ok: true, message: 'Acceso retirado.' };
}
