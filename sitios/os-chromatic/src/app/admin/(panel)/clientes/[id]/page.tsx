import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { updateClient } from '@/app/actions/admin/crm';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, PageHead, Section, Text } from '@/components/admin/fields';
import { BookingBadge, QuoteBadge } from '@/components/admin/Status';
import { Icon } from '@/components/ui/Icon';
import { shortDate } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import type { BookingStatus, QuoteStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Cliente' };

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { db, staff }] = await Promise.all([params, requireStaff()]);
  const { data: c } = await db.from('clients').select('*').eq('id', id).maybeSingle();
  if (!c) notFound();
  const [{ data: quotes }, { data: bookings }] = await Promise.all([
    db.from('quote_requests').select('id, code, status, created_at, description').eq('client_id', id).order('created_at', { ascending: false }),
    db.from('bookings').select('id, code, status, starts_at, timezone').eq('client_id', id).order('starts_at', { ascending: false }),
  ]);
  const admin = isAdminRole(staff?.role);
  return (
    <>
      <Link href="/admin/clientes" className="label link mb-8 inline-flex items-center gap-2 text-ash">
        <Icon name="arrowLeft" size={14} /> Clientes
      </Link>
      <PageHead title={c.full_name} description={`${c.email}${c.phone ? ` · ${c.phone}` : ''} · cliente desde ${shortDate(c.created_at)}`} />
      <div className="grid gap-12">
        <Section title="Historial">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <p className="label mb-3 text-ash">Citas</p>
              <ul className="border-t border-line">
                {(bookings ?? []).map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/reservas/${b.id}`} className="flex items-center justify-between gap-4 border-b border-line py-3 hover:bg-ink-2">
                      <span>
                        <span className="font-mono text-xs text-ash">{b.code}</span> <span className="ml-2 first-letter:uppercase">{shortDate(b.starts_at, b.timezone)}</span>
                      </span>
                      <BookingBadge status={b.status as BookingStatus} />
                    </Link>
                  </li>
                ))}
                {!bookings?.length && <li className="py-3 text-sm text-ash">Sin citas.</li>}
              </ul>
            </div>
            <div>
              <p className="label mb-3 text-ash">Cotizaciones</p>
              <ul className="border-t border-line">
                {(quotes ?? []).map((q) => (
                  <li key={q.id}>
                    <Link href={`/admin/cotizaciones/${q.id}`} className="flex items-center justify-between gap-4 border-b border-line py-3 hover:bg-ink-2">
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-xs text-ash">{q.code}</span> <span className="ml-2 text-sm text-bone-2">{q.description}</span>
                      </span>
                      <QuoteBadge status={q.status as QuoteStatus} />
                    </Link>
                  </li>
                ))}
                {!quotes?.length && <li className="py-3 text-sm text-ash">Sin cotizaciones.</li>}
              </ul>
            </div>
          </div>
        </Section>
        {admin && (
          <Section title="Ficha" description="Preferencias, alergias o notas útiles para la próxima sesión.">
            <ActionForm action={updateClient}>
              <input type="hidden" name="id" value={c.id} />
              <div className="grid gap-6 sm:grid-cols-3">
                <Text label="Nombre" name="full_name" defaultValue={c.full_name} required />
                <Text label="Teléfono" name="phone" defaultValue={c.phone ?? ''} />
                <Text label="Instagram" name="instagram" defaultValue={c.instagram ?? ''} />
              </div>
              <Text label="Etiquetas (separadas por coma)" name="tags" defaultValue={(c.tags ?? []).join(', ')} />
              <Area label="Notas" name="notes" defaultValue={c.notes ?? ''} rows={5} />
            </ActionForm>
          </Section>
        )}
      </div>
    </>
  );
}
