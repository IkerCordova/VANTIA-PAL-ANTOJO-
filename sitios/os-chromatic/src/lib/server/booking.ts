import 'server-only';
import { SCHEDULES } from '@/content/seed';
import { type AvailabilityInput, type DayAvailability, bookingWindow, computeAvailability } from '@/lib/booking/availability';
import { addDays, zonedToUtc } from '@/lib/booking/time';
import { getContent } from '@/lib/data/content';
import { adminClient } from '@/lib/supabase/admin';
import { ACTIVE_BOOKING_STATUSES, type Artist, type Location, type Service, type SiteContent, type StudioSettings } from '@/lib/types';

const MIN = 60_000;
const DAY = 86_400_000;

export interface BookingContext {
  content: SiteContent;
  settings: StudioSettings;
  artist: Artist;
  service: Service;
  location: Location;
}

/** Valida que artista, servicio y sede existan, estén activos y se correspondan. */
export async function bookingContext(artistId: string, serviceId: string, locationId: string): Promise<BookingContext | null> {
  const content = await getContent();
  const artist = content.artists.find((a) => a.id === artistId && a.is_active !== false);
  const service = content.services.find((s) => s.id === serviceId && s.is_active);
  const location = content.locations.find((l) => l.id === locationId && l.is_active);
  if (!artist || !service || !location || !artist.location_ids.includes(location.id)) return null;
  return { content, settings: content.settings, artist, service, location };
}

/** Reglas + agenda real (horario, bloqueos y citas activas) para un rango de fechas. */
export async function availabilityInput(ctx: BookingContext, from: string, to: string, now = Date.now()): Promise<AvailabilityInput> {
  const { settings: s, artist, service, location } = ctx;
  const tz = location.timezone;
  const rangeStart = new Date(zonedToUtc(from, '00:00', tz) - DAY).toISOString();
  const rangeEnd = new Date(zonedToUtc(addDays(to, 1), '00:00', tz) + DAY).toISOString();
  const base = {
    timezone: tz,
    durationMinutes: service.duration_minutes,
    slotIntervalMinutes: s.slot_interval_minutes,
    bufferMinutes: s.buffer_minutes,
    minNoticeHours: s.min_notice_hours,
    maxAdvanceDays: s.max_advance_days,
    from,
    to,
    now,
  };

  const db = adminClient();
  if (!db) {
    // Vista previa sin base de datos: horario inicial del seed, sin citas.
    const schedule = SCHEDULES.filter((x) => x.artist_id === artist.id && x.location_id === location.id);
    return { ...base, schedule, timeOff: [], bookings: [] };
  }

  const [sch, off, bk] = await Promise.all([
    db.from('artist_schedules').select('weekday, start_time, end_time').eq('artist_id', artist.id).eq('location_id', location.id),
    db.from('time_off').select('artist_id, location_id, starts_at, ends_at').lt('starts_at', rangeEnd).gt('ends_at', rangeStart),
    db
      .from('bookings')
      .select('starts_at, busy_until, status, hold_expires_at')
      .eq('artist_id', artist.id)
      .in('status', ACTIVE_BOOKING_STATUSES)
      .lt('starts_at', rangeEnd)
      .gt('busy_until', rangeStart),
  ]);
  if (sch.error || off.error || bk.error) throw new Error('No se pudo leer la agenda.');

  return {
    ...base,
    schedule: sch.data ?? [],
    timeOff: (off.data ?? [])
      .filter((t) => (t.artist_id == null || t.artist_id === artist.id) && (t.location_id == null || t.location_id === location.id))
      .map((t) => ({ start: Date.parse(t.starts_at), end: Date.parse(t.ends_at) })),
    // El motor suma el margen general; aquí se descuenta para respetar el margen guardado en cada cita.
    bookings: (bk.data ?? [])
      .filter((b) => !(b.status === 'pending' && b.hold_expires_at && Date.parse(b.hold_expires_at) < now))
      .map((b) => ({ start: Date.parse(b.starts_at), end: Date.parse(b.busy_until) - s.buffer_minutes * MIN })),
  };
}

export async function loadAvailability(ctx: BookingContext, from: string, to: string) {
  const now = Date.now();
  const window = bookingWindow({ timezone: ctx.location.timezone, minNoticeHours: ctx.settings.min_notice_hours, maxAdvanceDays: ctx.settings.max_advance_days }, now);
  const start = from < window.first ? window.first : from;
  const end = to > window.last ? window.last : to;
  if (start > end) return { window, days: [] as DayAvailability[] };
  const input = await availabilityInput(ctx, start, end, now);
  return { window, days: computeAvailability(input) };
}

export async function isOpenSlot(ctx: BookingContext, start: number) {
  const { dateKeyIn } = await import('@/lib/booking/time');
  const date = dateKeyIn(ctx.location.timezone, start);
  const input = await availabilityInput(ctx, date, date);
  const [day] = computeAvailability(input);
  return Boolean(day?.slots.some((x) => x.start === start));
}

/** Depósito aplicable: el del servicio, o el general si es un monto fijo. Null = no se cobra en línea. */
export function depositFor(s: StudioSettings, service: Service): number | null {
  if (!service.requires_deposit && !s.deposit_required) return null;
  const amount = service.deposit_amount ?? (s.deposit_type === 'fixed' ? s.deposit_amount : null);
  return amount && amount > 0 ? amount : null;
}

export function locationLine(l: Location) {
  return [l.name, l.address, `${l.city}, ${l.state}`].filter(Boolean).join(' · ');
}
