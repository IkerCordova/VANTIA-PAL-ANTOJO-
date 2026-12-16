import { addDays, dateKeyIn, minutesOf, weekdayOf, zonedToUtc } from './time';

/**
 * MOTOR DE DISPONIBILIDAD
 *
 * Calcula los horarios libres de un artista en una sede a partir de:
 *   · su horario semanal (en la zona horaria de la sede),
 *   · los bloqueos (vacaciones, convenciones, días cerrados),
 *   · las citas que ya ocupan la agenda (más el margen entre sesiones),
 *   · la anticipación mínima y el horizonte máximo de reserva.
 *
 * La base de datos tiene la última palabra: una restricción de exclusión impide
 * dos citas encimadas del mismo artista aunque dos personas reserven al mismo tiempo.
 */

export interface ScheduleWindow {
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface Interval {
  start: number;
  end: number;
}

export interface AvailabilityRules {
  timezone: string;
  durationMinutes: number;
  slotIntervalMinutes: number;
  bufferMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
}

export interface AvailabilityInput extends AvailabilityRules {
  from: string;
  to: string;
  now: number;
  schedule: ScheduleWindow[];
  /** Bloqueos [inicio, fin) en ms. */
  timeOff: Interval[];
  /** Citas activas [inicio, fin) en ms; el margen se suma aquí. */
  bookings: Interval[];
}

export interface Slot {
  start: number;
  end: number;
}

export interface DayAvailability {
  date: string;
  slots: Slot[];
  /** El artista trabaja ese día y las citas ya ocuparon todos sus horarios. */
  full: boolean;
  /** El artista no trabaja ese día (o está bloqueado completo). */
  closed: boolean;
}

const MIN = 60_000;

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/** Primer y último día reservables en la zona de la sede. */
export function bookingWindow(rules: Pick<AvailabilityRules, 'timezone' | 'minNoticeHours' | 'maxAdvanceDays'>, now: number) {
  const first = dateKeyIn(rules.timezone, now + rules.minNoticeHours * 3_600_000);
  const last = addDays(dateKeyIn(rules.timezone, now), rules.maxAdvanceDays);
  return { first, last };
}

export function computeAvailability(input: AvailabilityInput): DayAvailability[] {
  const { timezone, durationMinutes, slotIntervalMinutes, bufferMinutes } = input;
  const earliest = input.now + input.minNoticeHours * 3_600_000;
  const { last } = bookingWindow(input, input.now);
  const busy = input.bookings.map((b) => ({ start: b.start, end: b.end + bufferMinutes * MIN }));
  const days: DayAvailability[] = [];

  for (let date = input.from; date <= input.to; date = addDays(date, 1)) {
    const weekday = weekdayOf(date);
    const windows = input.schedule.filter((w) => w.weekday === weekday).sort((a, b) => minutesOf(a.start_time) - minutesOf(b.start_time));
    const slots: Slot[] = [];
    let works = false;
    let booked = false;

    if (date <= last) {
      for (const w of windows) {
        const wStart = zonedToUtc(date, w.start_time, timezone);
        const wEnd = zonedToUtc(date, w.end_time, timezone);
        if (wEnd - wStart < durationMinutes * MIN) continue;
        const dayBlocked = input.timeOff.some((t) => t.start <= wStart && t.end >= wEnd);
        if (!dayBlocked) works = true;
        for (let t = wStart; t + durationMinutes * MIN <= wEnd; t += slotIntervalMinutes * MIN) {
          if (t < earliest) continue;
          const session = { start: t, end: t + durationMinutes * MIN };
          const withBuffer = { start: t, end: session.end + bufferMinutes * MIN };
          if (input.timeOff.some((o) => overlaps(o, session))) continue;
          if (busy.some((b) => overlaps(b, withBuffer))) {
            booked = true;
            continue;
          }
          slots.push(session);
        }
      }
    }

    // Un día sin horarios solo por la anticipación mínima o un bloqueo parcial no es "lleno".
    days.push({ date, slots, full: works && booked && slots.length === 0, closed: !works });
  }
  return days;
}

/** Verifica un horario concreto con las mismas reglas que el calendario. */
export function isSlotAvailable(input: Omit<AvailabilityInput, 'from' | 'to'>, start: number): boolean {
  const date = dateKeyIn(input.timezone, start);
  const [day] = computeAvailability({ ...input, from: date, to: date });
  return Boolean(day?.slots.some((s) => s.start === start));
}
