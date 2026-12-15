import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageHead } from '@/components/admin/fields';
import { QuoteBadge } from '@/components/admin/Status';
import { cn } from '@/lib/cn';
import { BODY_ZONE_LABEL, QUOTE_STATUS_LABEL, SIZE_LABEL } from '@/lib/labels';
import { adminCatalog, shortDate } from '@/lib/server/admin-data';
import { requireStaff } from '@/lib/server/admin';
import { QUOTE_STATUSES, type BodyZone, type QuoteStatus, type SizeTier } from '@/lib/types';

export const metadata: Metadata = { title: 'Cotizaciones' };

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  const [{ db }, sp] = await Promise.all([requireStaff(), searchParams]);
  const estado = sp.estado && (QUOTE_STATUSES as readonly string[]).includes(sp.estado) ? sp.estado : null;
  let q = db.from('quote_requests').select('id, code, status, created_at, style_id, body_zone, size, artist_id, budget_min, budget_max, clients(full_name)').order('created_at', { ascending: false }).limit(200);
  if (estado) q = q.eq('status', estado);
  else q = q.not('status', 'in', '(archived)');
  if (sp.q) q = q.ilike('code', `%${sp.q.trim()}%`);
  const [{ data }, cat] = await Promise.all([q, adminCatalog(db)]);

  return (
    <>
      <PageHead title="Cotizaciones" description="Solicitudes del cotizador. El estimado guardado es el que vio el cliente con las tarifas de ese momento.">
        <form>
          <input name="q" defaultValue={sp.q} placeholder="Buscar folio" className="field w-40 py-2 text-sm" aria-label="Buscar folio" />
        </form>
      </PageHead>
      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Estados">
        {[null, ...QUOTE_STATUSES].map((s) => (
          <Link key={s ?? 'activas'} href={s ? `/admin/cotizaciones?estado=${s}` : '/admin/cotizaciones'} aria-current={s === estado ? 'page' : undefined} className={cn('label border px-3 py-2', s === estado ? 'border-bone bg-bone text-ink' : 'border-line text-ash hover:text-bone')}>
            {s ? QUOTE_STATUS_LABEL[s] : 'Activas'}
          </Link>
        ))}
      </nav>
      {!data?.length ? (
        <Empty>No hay cotizaciones aquí.</Empty>
      ) : (
        <ul className="border-t border-line">
          {data.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/cotizaciones/${r.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-line py-4 hover:bg-ink-2 md:grid-cols-[8rem_1fr_14rem_auto]">
                <span className="font-mono text-xs text-ash">{r.code}</span>
                <span className="min-w-0">
                  <span className="block truncate">{(r.clients as unknown as { full_name: string } | null)?.full_name}</span>
                  <span className="block truncate text-sm text-ash">
                    {cat.style.get(r.style_id ?? '')?.name ?? 'Estilo por definir'} · {BODY_ZONE_LABEL[r.body_zone as BodyZone]} · {SIZE_LABEL[r.size as SizeTier]}
                    {r.artist_id ? ` · ${cat.artist.get(r.artist_id)?.name}` : ''}
                  </span>
                </span>
                <span className="hidden text-sm text-ash md:block">{shortDate(r.created_at)}</span>
                <QuoteBadge status={r.status as QuoteStatus} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
