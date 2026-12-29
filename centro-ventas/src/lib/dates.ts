import { addDays, differenceInCalendarDays, format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/** Fecha local como AAAA-MM-DD (así se guardan las fechas de agenda, sin zona horaria) */
export const ymd = (d: Date = new Date()) => format(d, 'yyyy-MM-dd');
export const plusDays = (n: number, from: Date = new Date()) => ymd(addDays(from, n));
export const toDate = (date: string, time?: string | null) => parseISO(`${date}T${time ?? '00:00'}:00`);

export function fmt(d: Date | string, pattern: string) {
  const x = typeof d === 'string' ? parseISO(d) : d;
  return isValid(x) ? format(x, pattern, { locale: es }) : '';
}

/** 14:30 → 2:30 p. m. */
export function fmtTime(t: string | null | undefined) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}\u00a0${h < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`;
}

/** Hoy, Mañana, Ayer, «vie 2 ene», y con año si queda lejos */
export function fmtDay(date: string, now: Date = new Date()) {
  const d = toDate(date);
  const diff = differenceInCalendarDays(d, now);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  return fmt(d, Math.abs(diff) < 180 ? 'EEE d MMM' : 'd MMM yyyy').replace(/\./g, '');
}

export const fmtDayTime = (date: string, time?: string | null, now?: Date) => [fmtDay(date, now), fmtTime(time)].filter(Boolean).join(', ');
export const ago = (iso: string) => `hace ${formatDistanceToNowStrict(parseISO(iso), { locale: es })}`;
export const daysSince = (iso: string, now: Date = new Date()) => differenceInCalendarDays(now, parseISO(iso));
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function greeting(now: Date = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}
