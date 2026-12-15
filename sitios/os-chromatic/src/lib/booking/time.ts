/**
 * Utilidades de zona horaria sin dependencias.
 * Las sedes viven en zonas distintas: Tepic usa America/Mazatlan (UTC−7)
 * y Guadalajara America/Mexico_City (UTC−6). Toda hora de agenda se interpreta
 * en la zona de la sede y se guarda en UTC.
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(tz, f);
  }
  return f;
}

export interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function wallTimeIn(tz: string, instant: Date | number): WallTime {
  const parts = partsFormatter(tz).formatToParts(typeof instant === 'number' ? new Date(instant) : instant);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') % 24, minute: get('minute'), second: get('second') };
}

/** Desfase (ms) de la zona respecto a UTC en ese instante. */
export function tzOffsetMs(tz: string, instant: number): number {
  const w = wallTimeIn(tz, instant);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** Fecha "YYYY-MM-DD" y hora "HH:MM" locales de `tz` → instante UTC (ms). */
export function zonedToUtc(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = guess - tzOffsetMs(tz, guess);
  const second = guess - tzOffsetMs(tz, first);
  return second;
}

export const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" de un instante en la zona dada. */
export function dateKeyIn(tz: string, instant: number | Date): string {
  const w = wallTimeIn(tz, instant);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
}

export function timeKeyIn(tz: string, instant: number | Date): string {
  const w = wallTimeIn(tz, instant);
  return `${pad(w.hour)}:${pad(w.minute)}`;
}

/** Día de la semana (0 = domingo) de una fecha "YYYY-MM-DD". */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function isDateKey(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function formatDateLong(instant: number | string | Date, tz: string) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(instant));
}

export function formatTime(instant: number | string | Date, tz: string) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(instant));
}

export function formatDateTime(instant: number | string | Date, tz: string) {
  return `${formatDateLong(instant, tz)}, ${formatTime(instant, tz)}`;
}

/** Nombre corto de la zona ("UTC−7"), útil junto a la hora. */
export function tzLabel(tz: string, instant: number = Date.now()) {
  const h = tzOffsetMs(tz, instant) / 3_600_000;
  return `UTC${h >= 0 ? '+' : '−'}${Math.abs(h)}`;
}
