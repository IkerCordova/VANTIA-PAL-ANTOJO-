import 'server-only';
import { bookingIcs, googleCalendarLink } from '@/lib/booking/ics';
import { formatDateLong, formatTime, tzLabel } from '@/lib/booking/time';
import { getContent } from '@/lib/data/content';
import { SITE_URL } from '@/lib/env';
import { BOOKING_STATUS_LABEL } from '@/lib/labels';
import { formatMoney } from '@/lib/pricing/engine';
import { emailLayout, sendEmail } from '@/lib/server/email';
import { studioNotifyEmail } from '@/lib/server/studio';
import { adminClient } from '@/lib/supabase/admin';
import type { BookingStatus } from '@/lib/types';
import { locationLine } from './booking';

export interface BookingRow {
  id: string;
  code: string;
  access_token: string;
  status: BookingStatus;
  starts_at: string;
  ends_at: string;
  timezone: string;
  description: string | null;
  deposit_status: string;
  deposit_amount: number | null;
  currency: string;
  artist_id: string;
  service_id: string;
  location_id: string;
  cancel_reason: string | null;
  clients: { full_name: string; email: string; phone: string | null } | null;
}

export const BOOKING_SELECT =
  'id, code, access_token, status, starts_at, ends_at, timezone, description, deposit_status, deposit_amount, currency, artist_id, service_id, location_id, cancel_reason, clients(full_name, email, phone)';

export async function bookingById(id: string) {
  const db = adminClient();
  if (!db) return null;
  const { data } = await db.from('bookings').select(BOOKING_SELECT).eq('id', id).maybeSingle();
  return (data as unknown as BookingRow) ?? null;
}

export function bookingUrl(b: Pick<BookingRow, 'code' | 'access_token'>) {
  return `${SITE_URL}/reserva/${b.code}?t=${b.access_token}`;
}

/** Datos de la cita en palabras, con su zona horaria. */
export async function describeBooking(b: BookingRow) {
  const c = await getContent();
  const artist = c.artists.find((a) => a.id === b.artist_id);
  const service = c.services.find((s) => s.id === b.service_id);
  const location = c.locations.find((l) => l.id === b.location_id);
  const start = Date.parse(b.starts_at);
  const end = Date.parse(b.ends_at);
  const where = location ? locationLine(location) : '';
  const title = `${service?.name ?? 'Cita'} · ${c.settings.brand_name}`;
  const rows: [string, string][] = [
    ['Folio', b.code],
    ['Estado', BOOKING_STATUS_LABEL[b.status]],
    ['Fecha', formatDateLong(start, b.timezone)],
    ['Hora', `${formatTime(start, b.timezone)} – ${formatTime(end, b.timezone)} (${tzLabel(b.timezone, start)})`],
    ['Servicio', service?.name ?? '—'],
    ['Artista', artist?.name ?? '—'],
    ['Sede', where || '—'],
  ];
  if (b.deposit_amount) rows.push(['Depósito', `${formatMoney(b.deposit_amount, b.currency)} · ${b.deposit_status === 'paid' ? 'pagado' : b.deposit_status === 'pending' ? 'pendiente' : b.deposit_status}`]);
  const ics = bookingIcs({ uid: `${b.id}@os-chromatic`, start, end, title, description: `Folio ${b.code}\n${bookingUrl(b)}`, location: where, url: bookingUrl(b), cancelled: b.status === 'cancelled' });
  const gcal = googleCalendarLink({ start, end, title, description: `Folio ${b.code} · ${bookingUrl(b)}`, location: where });
  return { content: c, artist, service, location, start, end, where, title, rows, ics, gcal };
}

type Kind = 'requested' | 'deposit_paid' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed' | 'reminder';

const COPY: Record<Kind, { subject: (code: string) => string; title: string; intro: (name: string) => string }> = {
  requested: { subject: (c) => `Recibimos tu solicitud de cita ${c}`, title: 'Solicitud recibida', intro: (n) => `Hola ${n}, apartamos este horario para ti. El estudio revisará tu solicitud y te confirmará la cita.` },
  deposit_paid: { subject: (c) => `Depósito recibido · ${c}`, title: 'Depósito recibido', intro: (n) => `Gracias ${n}, recibimos tu depósito. El estudio confirmará tu cita en breve.` },
  confirmed: { subject: (c) => `Cita confirmada · ${c}`, title: 'Tu cita está confirmada', intro: (n) => `Hola ${n}, tu cita quedó confirmada. Te esperamos.` },
  rescheduled: { subject: (c) => `Cita reprogramada · ${c}`, title: 'Nueva fecha', intro: (n) => `Hola ${n}, tu cita cambió de fecha. Estos son los datos actualizados.` },
  cancelled: { subject: (c) => `Cita cancelada · ${c}`, title: 'Cita cancelada', intro: (n) => `Hola ${n}, tu cita fue cancelada.` },
  completed: { subject: (c) => `Gracias por tu visita · ${c}`, title: 'Gracias', intro: (n) => `Gracias ${n}. Sigue la guía de cuidados para que tu tatuaje sane bien, y escríbenos si tienes cualquier duda.` },
  reminder: { subject: (c) => `Recordatorio de tu cita · ${c}`, title: 'Te esperamos pronto', intro: (n) => `Hola ${n}, te recordamos tu próxima cita. Descansa bien, come antes de llegar y evita el alcohol las 24 horas previas.` },
};

/** Correo al cliente (con .ics) y aviso al estudio. Devuelve si el correo al cliente salió. */
export async function notifyBooking(b: BookingRow, kind: Kind, opts: { notifyStudio?: boolean; reason?: string } = {}) {
  if (!b.clients) return false;
  const d = await describeBooking(b);
  const copy = COPY[kind];
  const name = b.clients.full_name.split(' ')[0];
  const rows = opts.reason ? [...d.rows, ['Motivo', opts.reason] as [string, string]] : d.rows;
  const mail = emailLayout({
    brand: d.content.settings.brand_name,
    preheader: `${copy.title} · ${b.code}`,
    title: copy.title,
    intro: copy.intro(name),
    rows,
    cta: kind === 'completed' ? { label: 'Guía de cuidados', href: `${SITE_URL}/cuidados` } : { label: 'Ver mi cita', href: bookingUrl(b) },
    footer: d.content.settings.cancellation_policy ?? undefined,
  });
  const attach = kind !== 'completed' ? [{ filename: `${b.code}.ics`, content: Buffer.from(d.ics).toString('base64') }] : undefined;
  const sent = await sendEmail({ to: b.clients.email, subject: copy.subject(b.code), ...mail, attachments: attach });

  if (opts.notifyStudio) {
    const to = await studioNotifyEmail();
    if (to) {
      await sendEmail({
        to,
        replyTo: b.clients.email,
        subject: `${copy.title} · ${b.code} · ${b.clients.full_name}`,
        ...emailLayout({
          brand: d.content.settings.brand_name,
          preheader: `${b.clients.full_name} · ${d.rows[2][1]}`,
          title: `${copy.title} · ${b.code}`,
          intro: b.description || 'Sin descripción.',
          rows: [['Cliente', b.clients.full_name], ['Correo', b.clients.email], ['Teléfono', b.clients.phone ?? '—'], ...rows],
          cta: { label: 'Abrir en el panel', href: `${SITE_URL}/admin/reservas/${b.id}` },
        }),
      });
    }
  }
  return sent.sent;
}
