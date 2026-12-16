import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, PageHead } from '@/components/admin/fields';
import { formatDateTime } from '@/lib/booking/time';
import { BOOKING_STATUS_LABEL } from '@/lib/labels';
import { requireRole } from '@/lib/server/admin';
import type { BookingStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Avisos' };

const TZ = 'America/Mazatlan';

export default async function NotificationsPage() {
  const { db } = await requireRole(['owner', 'admin']);
  const [{ data: s }, { data: priv }, { data: events }, { data: sent }] = await Promise.all([
    db.from('settings').select('whatsapp, reminder_hours').eq('id', 1).single(),
    db.from('settings_private').select('notify_email').eq('id', 1).maybeSingle(),
    db.from('booking_events').select('id, booking_id, from_status, to_status, note, created_at, bookings(code, timezone)').order('created_at', { ascending: false }).limit(40),
    db.from('booking_notifications').select('booking_id, kind, sent_at, bookings(code, timezone)').order('sent_at', { ascending: false }).limit(40),
  ]);
  const email = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const cron = Boolean(process.env.CRON_SECRET);
  const hours = ((s?.reminder_hours as number[] | null) ?? []).slice().sort((a, b) => b - a);

  const channels: [string, boolean, string][] = [
    ['Correo', email, email ? 'Se envían los correos de la lista de abajo.' : 'Sin configurar: el sitio guarda todo, pero nadie recibe correo.'],
    ['Correo del estudio', Boolean(priv?.notify_email), priv?.notify_email ? `Los avisos al estudio llegan a ${priv.notify_email}.` : 'Sin correo de avisos: agrégalo en Ajustes para recibir solicitudes nuevas.'],
    ['WhatsApp del estudio', Boolean(s?.whatsapp), s?.whatsapp ? 'Los clientes pueden continuar por WhatsApp desde el cotizador, la reserva y la confirmación.' : 'Sin número: los botones de WhatsApp no se muestran.'],
    ['Recordatorios automáticos', cron && hours.length > 0, cron ? (hours.length ? `Tarea programada activa: ${hours.join(' y ')} h antes de cada cita.` : 'Tarea programada lista, pero sin horas de recordatorio en Ajustes.') : 'Falta CRON_SECRET en el hosting para la tarea programada.'],
  ];

  // Lo que el sistema envía solo (ver lib/server/notify.ts y las acciones).
  const messages: [string, string, string][] = [
    ['Solicitud de cotización', 'Al enviar el configurador de tatuaje', 'Cliente y estudio'],
    ['Solicitud de cita', 'Al apartar un horario en la agenda', 'Cliente y estudio'],
    ['Depósito recibido', 'Cuando el pago en línea del depósito se confirma', 'Cliente y estudio'],
    ['Cita confirmada', 'Cuando confirmas la cita en Reservas', 'Cliente'],
    ['Cita reprogramada', 'Cuando cambias la fecha de la cita', 'Cliente'],
    ['Cita cancelada', 'Cuando el estudio o el cliente la cancelan', 'Cliente (y estudio si cancela el cliente)'],
    ['Gracias por tu visita', 'Al marcar la cita como realizada, con la guía de cuidados', 'Cliente'],
    ['Recordatorio', hours.length ? `${hours.join(' y ')} h antes de la cita` : 'Según las horas de Ajustes', 'Cliente'],
    ['Mensaje de contacto', 'Al enviar el formulario de contacto', 'Estudio'],
  ];

  type Item = { key: string; at: string; tz: string; code: string | null; bookingId: string; text: string };
  const status = (x: string | null) => (x ? (BOOKING_STATUS_LABEL[x as BookingStatus] ?? x) : null);
  const items: Item[] = [
    ...(events ?? []).map((e) => {
      const b = e.bookings as unknown as { code: string; timezone: string } | null;
      const from = status(e.from_status);
      return { key: `e${e.id}`, at: e.created_at, tz: b?.timezone ?? TZ, code: b?.code ?? null, bookingId: e.booking_id, text: `${from ? `${from} → ` : ''}${status(e.to_status)}${e.note ? ` · ${e.note}` : ''}` };
    }),
    ...(sent ?? []).map((n) => {
      const b = n.bookings as unknown as { code: string; timezone: string } | null;
      return { key: `n${n.booking_id}${n.kind}`, at: n.sent_at, tz: b?.timezone ?? TZ, code: b?.code ?? null, bookingId: n.booking_id, text: `Recordatorio enviado (${n.kind.replace('reminder_', '').replace('h', ' h antes')})` };
    }),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 50);

  return (
    <>
      <PageHead title="Avisos" description="Qué mensajes envía el sitio, por qué canal y qué pasó con las citas recientemente. Las claves se configuran en el hosting; los datos del estudio, en Ajustes." />

      <section className="mb-14" aria-labelledby="canales">
        <h2 id="canales" className="label mb-4 text-ash">
          Canales
        </h2>
        <ul className="grid gap-px border border-line bg-line md:grid-cols-2">
          {channels.map(([name, ok, text]) => (
            <li key={name} className="flex items-start justify-between gap-4 bg-ink p-5">
              <div>
                <p className="text-lg">{name}</p>
                <p className="mt-1 text-sm leading-relaxed text-ash">{text}</p>
              </div>
              <Badge tone={ok ? 'solid' : 'dashed'}>{ok ? 'Activo' : 'Pendiente'}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ash">
          Claves y servicios externos en{' '}
          <Link href="/admin/integraciones" className="link text-bone">
            Integraciones
          </Link>
          ; correo de avisos y recordatorios en{' '}
          <Link href="/admin/ajustes" className="link text-bone">
            Ajustes
          </Link>
          .
        </p>
      </section>

      <section className="mb-14" aria-labelledby="mensajes">
        <h2 id="mensajes" className="label mb-4 text-ash">
          Mensajes automáticos {!email && '· sin enviar mientras el correo no esté configurado'}
        </h2>
        <ul className="border-t border-line">
          {messages.map(([name, when, to]) => (
            <li key={name} className="grid gap-1 border-b border-line py-4 md:grid-cols-[14rem_1fr_16rem] md:gap-6">
              <span>{name}</span>
              <span className="text-sm text-bone-2">{when}</span>
              <span className="text-sm text-ash md:text-right">{to}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="actividad">
        <h2 id="actividad" className="label mb-4 text-ash">
          Actividad reciente de citas
        </h2>
        {items.length === 0 ? (
          <Empty>Sin actividad todavía.</Empty>
        ) : (
          <ul className="border-t border-line">
            {items.map((it) => (
              <li key={it.key}>
                <Link href={`/admin/reservas/${it.bookingId}`} className="grid gap-1 border-b border-line py-3 hover:bg-ink-2 md:grid-cols-[16rem_8rem_1fr] md:gap-6">
                  <span className="text-sm text-ash first-letter:uppercase">{formatDateTime(it.at, it.tz)}</span>
                  <span className="font-mono text-xs leading-6 text-ash">{it.code}</span>
                  <span className="text-sm text-bone-2">{it.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
