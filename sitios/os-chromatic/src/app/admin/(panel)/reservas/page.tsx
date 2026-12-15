import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageHead } from '@/components/admin/fields';
import { BookingBadge, DepositBadge } from '@/components/admin/Status';
import { formatDateLong, formatTime } from '@/lib/booking/time';
import { cn } from '@/lib/cn';
import { adminCatalog } from '@/lib/server/admin-data';
import { requireStaff } from '@/lib/server/admin';
import type { BookingStatus, DepositStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Reservas' };

const VIEWS = {
  atender: { label: 'Por atender', statuses: ['pending', 'awaiting_approval'] },
  proximas: { label: 'Próximas', statuses: ['confirmed', 'rescheduled'] },
  historial: { label: 'Historial', statuses: ['completed', 'cancelled'] },
  todas: { label: 'Todas', statuses: [] as string[] },
} as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ vista?: string; q?: string }> }) {
  const [{ db }, sp] = await Promise.all([requireStaff(), searchParams]);
  const vista = (sp.vista && sp.vista in VIEWS ? sp.vista : 'atender') as keyof typeof VIEWS;
  const v = VIEWS[vista];
  let query = db.from('bookings').select('id, code, status, deposit_status, starts_at, ends_at, timezone, artist_id, service_id, location_id, clients(full_name, phone)').limit(200);
  if (v.statuses.length) query = query.in('status', v.statuses);
  if (vista === 'proximas') query = query.gte('starts_at', new Date().toISOString());
  query = vista === 'historial' || vista === 'todas' ? query.order('starts_at', { ascending: false }) : query.order('starts_at');
  if (sp.q) query = query.ilike('code', `%${sp.q.trim()}%`);
  const [{ data }, cat] = await Promise.all([query, adminCatalog(db)]);

  // Agrupa por día local de la sede.
  const groups = new Map<string, NonNullable<typeof data>>();
  for (const b of data ?? []) {
    const day = formatDateLong(b.starts_at, b.timezone);
    groups.set(day, [...(groups.get(day) ?? []), b]);
  }

  return (
    <>
      <PageHead title="Reservas" description="Cada cita aparta su horario en cuanto se solicita. Confirma, reprograma o cancela; el cliente recibe un correo con su archivo de calendario.">
        <form className="flex">
          <input type="hidden" name="vista" value={vista} />
          <input name="q" defaultValue={sp.q} placeholder="Buscar folio" className="field w-40 py-2 text-sm" aria-label="Buscar folio" />
        </form>
      </PageHead>
      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Vistas">
        {Object.entries(VIEWS).map(([k, x]) => (
          <Link key={k} href={`/admin/reservas?vista=${k}`} aria-current={k === vista ? 'page' : undefined} className={cn('label border px-3 py-2', k === vista ? 'border-bone bg-bone text-ink' : 'border-line text-ash hover:text-bone')}>
            {x.label}
          </Link>
        ))}
      </nav>
      {groups.size === 0 ? (
        <Empty>No hay citas en esta vista.</Empty>
      ) : (
        <div className="grid gap-10">
          {[...groups].map(([day, rows]) => (
            <section key={day}>
              <h2 className="label mb-3 text-ash first-letter:uppercase">{day}</h2>
              <ul className="border-t border-line">
                {rows.map((b) => {
                  const client = b.clients as unknown as { full_name: string; phone: string | null } | null;
                  return (
                    <li key={b.id}>
                      <Link href={`/admin/reservas/${b.id}`} className="grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-2 border-b border-line py-4 hover:bg-ink-2 md:grid-cols-[6rem_1fr_12rem_auto]">
                        <span className="font-mono text-sm">{formatTime(b.starts_at, b.timezone)}</span>
                        <span className="min-w-0">
                          <span className="block truncate">{client?.full_name}</span>
                          <span className="block truncate text-sm text-ash">
                            {cat.service.get(b.service_id)?.name} · {cat.artist.get(b.artist_id)?.name} · {cat.location.get(b.location_id)?.name}
                          </span>
                        </span>
                        <span className="col-start-2 font-mono text-xs text-ash md:col-start-auto">{b.code}</span>
                        <span className="col-start-2 flex flex-wrap gap-2 md:col-start-auto md:justify-end">
                          <DepositBadge status={b.deposit_status as DepositStatus} />
                          <BookingBadge status={b.status as BookingStatus} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
