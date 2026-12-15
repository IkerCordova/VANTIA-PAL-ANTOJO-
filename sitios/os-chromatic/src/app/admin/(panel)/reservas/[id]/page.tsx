import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { rescheduleBooking, saveBookingNotes, setBookingStatus, setDeposit } from '@/app/actions/admin/bookings';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { References } from '@/components/admin/References';
import { BookingBadge, DepositBadge } from '@/components/admin/Status';
import { Icon } from '@/components/ui/Icon';
import { dateKeyIn, timeKeyIn } from '@/lib/booking/time';
import { BOOKING_STATUS_LABEL } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import { formatMoney } from '@/lib/pricing/engine';
import { adminCatalog, shortDate, when } from '@/lib/server/admin-data';
import { requireStaff } from '@/lib/server/admin';
import type { BookingStatus, DepositStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Cita' };

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { db }] = await Promise.all([params, requireStaff()]);
  const { data: b } = await db.from('bookings').select('*, clients(id, full_name, email, phone, instagram), quote_requests(id, code)').eq('id', id).maybeSingle();
  if (!b) notFound();
  const [cat, events] = await Promise.all([adminCatalog(db), db.from('booking_events').select('from_status, to_status, starts_at, note, created_at').eq('booking_id', id).order('created_at')]);
  const client = b.clients as { id: string; full_name: string; email: string; phone: string | null; instagram: string | null };
  const quote = b.quote_requests as { id: string; code: string } | null;
  const w = when(b.starts_at, b.timezone);
  const end = when(b.ends_at, b.timezone);
  const status = b.status as BookingStatus;
  const open = ['pending', 'awaiting_approval', 'confirmed', 'rescheduled'].includes(status);
  const wa = client.phone ? whatsappLink({ whatsapp: client.phone.replace(/^\+/, '').replace(/^(?!52)(\d{10})$/, '52$1') }, `Hola ${client.full_name.split(' ')[0]}, te escribimos del estudio por tu cita ${b.code}.`) : null;

  return (
    <>
      <Link href="/admin/reservas" className="label link mb-8 inline-flex items-center gap-2 text-ash">
        <Icon name="arrowLeft" size={14} /> Reservas
      </Link>
      <PageHead title={b.code} description={`${w.date} · ${w.time} – ${end.time} (${w.tz})`}>
        <DepositBadge status={b.deposit_status as DepositStatus} />
        <BookingBadge status={status} />
      </PageHead>

      <div className="grid gap-12">
        <Section title="Cita">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {[
              ['Servicio', cat.service.get(b.service_id)?.name],
              ['Artista', cat.artist.get(b.artist_id)?.name],
              ['Sede', cat.location.get(b.location_id)?.name],
              ['Margen posterior', `${b.buffer_minutes} min`],
              ['Depósito', b.deposit_amount ? formatMoney(Number(b.deposit_amount), b.currency) : 'No aplica'],
              ['Cotización', quote ? <Link key="q" href={`/admin/cotizaciones/${quote.id}`} className="link">{quote.code}</Link> : '—'],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt className="label text-ash">{k}</dt>
                <dd className="mt-1">{v ?? '—'}</dd>
              </div>
            ))}
          </dl>
          {b.description && <p className="whitespace-pre-line border-l border-line-2 pl-4 leading-relaxed text-bone-2">{b.description}</p>}
          {b.cancel_reason && <p className="text-sm text-ash">Motivo de cancelación: {b.cancel_reason}</p>}
          <References db={db} paths={b.reference_paths ?? []} />
        </Section>

        <Section title="Cliente">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link href={`/admin/clientes/${client.id}`} className="link text-xl">
                {client.full_name}
              </Link>
              <p className="mt-1 text-sm text-ash">
                {client.email} · {client.phone ?? 'sin teléfono'} {client.instagram ? `· @${client.instagram}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line">
                  <Icon name="whatsapp" size={16} /> WhatsApp
                </a>
              )}
              <a href={`mailto:${client.email}?subject=${encodeURIComponent(`Tu cita ${b.code}`)}`} className="btn btn-line">
                <Icon name="mail" size={16} /> Correo
              </a>
            </div>
          </div>
        </Section>

        {open && (
          <Section title="Estado" description="El cliente recibe un correo con cada cambio (si el correo está configurado).">
            <div className="flex flex-wrap gap-3">
              {status !== 'confirmed' && (
                <ActionForm action={setBookingStatus} submit="Confirmar cita" inline>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="to" value="confirmed" />
                </ActionForm>
              )}
              {(status === 'confirmed' || status === 'rescheduled') && (
                <ActionForm action={setBookingStatus} submit="Marcar como completada" variant="line" inline>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="to" value="completed" />
                </ActionForm>
              )}
            </div>
            <ActionForm action={rescheduleBooking} submit="Reprogramar" variant="line" inline>
              <input type="hidden" name="id" value={b.id} />
              <Text label="Nueva fecha" name="date" type="date" defaultValue={dateKeyIn(b.timezone, Date.parse(b.starts_at))} className="[&_input]:[color-scheme:dark]" />
              <Text label={`Hora (${w.tz})`} name="time" type="time" step={900} defaultValue={timeKeyIn(b.timezone, Date.parse(b.starts_at))} className="[&_input]:[color-scheme:dark]" />
            </ActionForm>
            <ActionForm action={setBookingStatus} submit="Cancelar cita" variant="line" inline confirm="¿Cancelar esta cita? Se libera el horario y se avisa al cliente.">
              <input type="hidden" name="id" value={b.id} />
              <input type="hidden" name="to" value="cancelled" />
              <Text label="Motivo (se envía al cliente)" name="reason" className="min-w-64 flex-1" />
            </ActionForm>
          </Section>
        )}

        {b.deposit_status !== 'not_required' && (
          <Section title="Depósito" description="Los pagos con Stripe se marcan solos. Usa esto para transferencias o efectivo.">
            <ActionForm action={setDeposit} submit="Actualizar depósito" variant="line" inline>
              <input type="hidden" name="id" value={b.id} />
              <Select
                label="Estado del depósito"
                name="deposit"
                defaultValue={b.deposit_status}
                options={[
                  { value: 'pending', label: 'Pendiente' },
                  { value: 'paid', label: 'Pagado' },
                  { value: 'waived', label: 'Exentado' },
                  { value: 'refunded', label: 'Reembolsado' },
                ]}
              />
            </ActionForm>
          </Section>
        )}

        <Section title="Notas internas" description="Solo las ve el equipo.">
          <ActionForm action={saveBookingNotes} variant="line">
            <input type="hidden" name="id" value={b.id} />
            <Text label={`Precio acordado (${b.currency})`} name="price" inputMode="decimal" defaultValue={b.price ?? ''} className="max-w-xs" />
            <Area label="Notas" name="internal_notes" defaultValue={b.internal_notes ?? ''} />
          </ActionForm>
        </Section>

        <Section title="Historial">
          <ol className="grid gap-3 text-sm">
            {(events.data ?? []).map((e, i) => (
              <li key={i} className="flex flex-wrap gap-x-4 text-bone-2">
                <span className="font-mono text-xs text-ash">{shortDate(e.created_at, b.timezone)}</span>
                <span>
                  {e.from_status ? `${BOOKING_STATUS_LABEL[e.from_status as BookingStatus]} → ` : 'Creada · '}
                  {BOOKING_STATUS_LABEL[e.to_status as BookingStatus]}
                  {e.note ? ` · ${e.note}` : ''}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </>
  );
}
