import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageHead } from '@/components/admin/fields';
import { BookingBadge, DepositBadge } from '@/components/admin/Status';
import { formatDateLong, formatTime } from '@/lib/booking/time';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/pricing/engine';
import { adminCatalog } from '@/lib/server/admin-data';
import { requireRole } from '@/lib/server/admin';
import { stripeConfigured } from '@/lib/server/stripe';
import { ACTIVE_BOOKING_STATUSES, type BookingStatus, type DepositStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Pagos' };

const VIEWS = {
  cobrar: 'Por cobrar',
  pagados: 'Pagados',
  todos: 'Todos',
} as const;

type Row = {
  id: string;
  code: string;
  status: BookingStatus;
  deposit_status: DepositStatus;
  deposit_amount: number | string | null;
  currency: string;
  starts_at: string;
  timezone: string;
  stripe_payment_intent: string | null;
  service_id: string;
  artist_id: string;
  clients: { full_name: string } | null;
};

/** Suma por moneda: "$1,500 MXN" (o varias si el estudio cambió de moneda). */
function total(rows: Row[]) {
  const by = new Map<string, number>();
  for (const r of rows) by.set(r.currency, (by.get(r.currency) ?? 0) + Number(r.deposit_amount ?? 0));
  return by.size ? [...by].map(([cur, n]) => formatMoney(n, cur)).join(' · ') : '—';
}

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const [{ db }, sp] = await Promise.all([requireRole(['owner', 'admin']), searchParams]);
  const vista = (sp.vista && sp.vista in VIEWS ? sp.vista : 'cobrar') as keyof typeof VIEWS;
  const [{ data }, cat] = await Promise.all([
    db.from('bookings').select('id, code, status, deposit_status, deposit_amount, currency, starts_at, timezone, stripe_payment_intent, service_id, artist_id, clients(full_name)').neq('deposit_status', 'not_required').order('starts_at', { ascending: false }).limit(300),
    adminCatalog(db),
  ]);
  const all = (data ?? []) as unknown as Row[];
  const active = (r: Row) => ACTIVE_BOOKING_STATUSES.includes(r.status);
  // Un depósito pendiente de una cita cancelada ya no se cobra.
  const toCollect = all.filter((r) => r.deposit_status === 'pending' && active(r));
  const paid = all.filter((r) => r.deposit_status === 'paid');
  const refunded = all.filter((r) => r.deposit_status === 'refunded');
  const waived = all.filter((r) => r.deposit_status === 'waived');
  const rows = vista === 'cobrar' ? toCollect : vista === 'pagados' ? paid : all;
  const online = stripeConfigured();

  const tiles: [string, string, string][] = [
    ['Por cobrar', total(toCollect), `${toCollect.length} ${toCollect.length === 1 ? 'cita' : 'citas'}`],
    ['Cobrado', total(paid), `${paid.length} ${paid.length === 1 ? 'depósito' : 'depósitos'}`],
    ['Reembolsado', total(refunded), `${refunded.length}`],
    ['Exentos', String(waived.length), 'sin depósito por decisión del estudio'],
  ];

  return (
    <>
      <PageHead title="Pagos" description="Depósitos de las reservas. El monto sale de cada servicio o de la regla general en Ajustes; el estado se cambia en cada reserva." />
      <p className="mb-8 border border-line p-4 text-sm leading-relaxed text-bone-2">
        {online ? 'Cobro en línea activo: el cliente paga el depósito al apartar y la reserva se marca como pagada sola.' : 'Sin cobro en línea: el depósito se coordina con el cliente y se marca a mano en cada reserva.'}{' '}
        <Link href="/admin/integraciones" className="link text-bone">
          Integraciones
        </Link>
      </p>
      <dl className="mb-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([k, v, note]) => (
          <div key={k} className="bg-ink p-5">
            <dt className="label text-ash">{k}</dt>
            <dd className="display mt-3 text-3xl leading-none">{v}</dd>
            <dd className="mt-2 text-xs text-ash">{note}</dd>
          </div>
        ))}
      </dl>
      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Vistas">
        {Object.entries(VIEWS).map(([k, label]) => (
          <Link key={k} href={`/admin/pagos?vista=${k}`} aria-current={k === vista ? 'page' : undefined} className={cn('label border px-3 py-2', k === vista ? 'border-bone bg-bone text-ink' : 'border-line text-ash hover:text-bone')}>
            {label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>{all.length === 0 ? 'Todavía no hay reservas con depósito. Configúralo por servicio o en Ajustes.' : 'No hay depósitos en esta vista.'}</Empty>
      ) : (
        <ul className="border-t border-line">
          {rows.map((b) => (
            <li key={b.id}>
              <Link href={`/admin/reservas/${b.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-line py-4 hover:bg-ink-2 md:grid-cols-[11rem_1fr_8rem_auto]">
                <span className="text-sm text-ash first-letter:uppercase">
                  {formatDateLong(b.starts_at, b.timezone)}, {formatTime(b.starts_at, b.timezone)}
                </span>
                <span className="col-span-2 min-w-0 md:col-span-1">
                  <span className="block truncate">{b.clients?.full_name}</span>
                  <span className="block truncate text-sm text-ash">
                    {cat.service.get(b.service_id)?.name} · {cat.artist.get(b.artist_id)?.name} · <span className="font-mono text-xs">{b.code}</span>
                  </span>
                </span>
                <span className="font-mono text-sm">
                  {b.deposit_amount != null ? formatMoney(Number(b.deposit_amount), b.currency) : '—'}
                  {b.stripe_payment_intent && <span className="label ml-2 text-ash">en línea</span>}
                </span>
                <span className="flex flex-wrap gap-2 md:justify-end">
                  <DepositBadge status={b.deposit_status} />
                  <BookingBadge status={b.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
