import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageHead } from '@/components/admin/fields';
import { shortDate } from '@/lib/server/admin-data';
import { requireStaff } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Clientes' };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ db }, sp] = await Promise.all([requireStaff(), searchParams]);
  let query = db.from('clients').select('id, full_name, email, phone, instagram, created_at, tags, quote_requests(count), bookings(count)').order('created_at', { ascending: false }).limit(300);
  const term = sp.q?.trim().replace(/[%,()]/g, '');
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,instagram.ilike.%${term}%`);
  const { data } = await query;
  return (
    <>
      <PageHead title="Clientes" description="Se crean solos con cada cotización o reserva (un cliente por correo).">
        <form>
          <input name="q" defaultValue={sp.q} placeholder="Nombre, correo, teléfono" className="field w-64 py-2 text-sm" aria-label="Buscar cliente" />
        </form>
      </PageHead>
      {!data?.length ? (
        <Empty>{term ? 'Sin resultados.' : 'Aún no hay clientes.'}</Empty>
      ) : (
        <ul className="border-t border-line">
          {data.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clientes/${c.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-line py-4 hover:bg-ink-2 md:grid-cols-[1fr_16rem_8rem_8rem]">
                <span className="min-w-0">
                  <span className="block truncate">{c.full_name}</span>
                  <span className="block truncate text-sm text-ash">
                    {c.email}
                    {c.phone ? ` · ${c.phone}` : ''}
                  </span>
                </span>
                <span className="hidden text-sm text-ash md:block">
                  {(c.quote_requests as unknown as { count: number }[])[0]?.count ?? 0} cotizaciones · {(c.bookings as unknown as { count: number }[])[0]?.count ?? 0} citas
                </span>
                <span className="hidden truncate text-xs text-ash md:block">{(c.tags ?? []).join(', ')}</span>
                <span className="text-right text-sm text-ash">{shortDate(c.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
