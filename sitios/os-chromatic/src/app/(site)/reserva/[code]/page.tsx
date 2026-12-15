import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CancelBooking } from '@/components/booking/CancelBooking';
import { Icon } from '@/components/ui/Icon';
import { BOOKING_STATUS_LABEL } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import { BOOKING_SELECT, type BookingRow, describeBooking } from '@/lib/server/notify';
import { adminClient } from '@/lib/supabase/admin';

export const metadata: Metadata = { title: 'Tu cita', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const STATUS_COPY: Record<string, string> = {
  pending: 'Tu horario está apartado mientras completas el depósito.',
  awaiting_approval: 'El estudio está revisando tu solicitud. Te avisaremos cuando quede confirmada.',
  confirmed: 'Tu cita está confirmada. Te esperamos.',
  rescheduled: 'Tu cita cambió de fecha. Estos son los datos vigentes.',
  cancelled: 'Esta cita fue cancelada.',
  completed: 'Gracias por tu visita. Sigue la guía de cuidados para una buena cicatrización.',
};

export default async function BookingStatusPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string; pago?: string }> }) {
  const [{ code }, { t, pago }] = await Promise.all([params, searchParams]);
  const db = adminClient();
  if (!db || !t || !/^[a-f0-9]{48}$/.test(t) || !/^CITA-[2-9A-HJ-NP-Z]{6}$/.test(code)) notFound();
  const { data } = await db.from('bookings').select(BOOKING_SELECT).eq('code', code).eq('access_token', t).maybeSingle();
  if (!data) notFound();
  const b = data as unknown as BookingRow;
  const d = await describeBooking(b);
  const s = d.content.settings;
  const active = ['pending', 'awaiting_approval', 'confirmed', 'rescheduled'].includes(b.status);
  const wa = whatsappLink(s, `Hola, tengo la cita ${b.code}.`);

  return (
    <section className="wrap pb-28 pt-36 md:pt-44">
      <p className="label mb-6 text-ash">Tu cita · {BOOKING_STATUS_LABEL[b.status]}</p>
      <h1 className="display whitespace-nowrap text-[clamp(2.6rem,8vw,8rem)] leading-[0.85] tracking-tight">{b.code}</h1>
      <p className="mt-8 max-w-xl text-lg leading-relaxed text-bone-2">{STATUS_COPY[b.status]}</p>
      {pago === 'ok' && b.deposit_status !== 'paid' && (
        <p className="mt-4 max-w-xl text-sm text-ash" role="status">
          Estamos confirmando tu pago con el banco; esta página se actualiza en cuanto llegue.
        </p>
      )}
      {pago === 'cancelado' && b.deposit_status !== 'paid' && b.status === 'pending' && (
        <p className="mt-4 max-w-xl text-sm text-ash" role="status">
          No se completó el pago. Tu horario sigue apartado por un tiempo limitado; escríbenos si necesitas ayuda.
        </p>
      )}

      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <dl className="border-t border-line lg:col-span-7">
          {d.rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="label text-ash">{k}</dt>
              <dd className="text-bone-2 first-letter:uppercase">{v}</dd>
            </div>
          ))}
          {b.cancel_reason && b.status === 'cancelled' && (
            <div className="grid grid-cols-[7rem_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="label text-ash">Motivo</dt>
              <dd className="text-bone-2">{b.cancel_reason}</dd>
            </div>
          )}
        </dl>
        <div className="grid content-start gap-3 lg:col-span-4 lg:col-start-9">
          {active && (
            <>
              <a href={`/api/reserva/${b.code}/ics?t=${t}`} className="btn btn-solid justify-center">
                <Icon name="calendar" size={16} /> Descargar .ics
              </a>
              <a href={d.gcal} target="_blank" rel="noopener noreferrer" className="btn btn-line justify-center">
                Agregar a Google Calendar
              </a>
            </>
          )}
          {d.location?.maps_url && (
            <a href={d.location.maps_url} target="_blank" rel="noopener noreferrer" className="btn btn-line justify-center">
              <Icon name="pin" size={16} /> Cómo llegar
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line justify-center">
              <Icon name="whatsapp" size={16} /> Escribir al estudio
            </a>
          )}
          <Link href="/cuidados" className="label link mt-4 justify-self-start text-ash">
            Guía de cuidados
          </Link>
          {active && <CancelBooking code={b.code} token={t} />}
        </div>
      </div>
    </section>
  );
}
