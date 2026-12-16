import Link from 'next/link';
import { Badge, Empty, PageHead } from '@/components/admin/fields';
import { BookingBadge, QuoteBadge } from '@/components/admin/Status';
import { getContent } from '@/lib/data/content';
import { formatMoney } from '@/lib/pricing/engine';
import { adminCatalog, shortDate } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import { googleConnection } from '@/lib/server/google';
import { adminClient } from '@/lib/supabase/admin';
import type { BookingStatus, QuoteStatus } from '@/lib/types';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ 'sin-permiso'?: string }> }) {
  const [{ db, staff }, sp] = await Promise.all([requireStaff(), searchParams]);
  const admin = isAdminRole(staff!.role);
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 86_400_000);
  const [stats, upcoming, quotes, cat] = await Promise.all([
    db.rpc('dashboard_stats'),
    db.from('bookings').select('id, code, status, starts_at, timezone, artist_id, service_id, clients(full_name)').in('status', ['pending', 'awaiting_approval', 'confirmed', 'rescheduled']).gte('starts_at', now.toISOString()).lte('starts_at', week.toISOString()).order('starts_at').limit(20),
    db.from('quote_requests').select('id, code, status, created_at, description, clients(full_name)').order('created_at', { ascending: false }).limit(6),
    adminCatalog(db),
  ]);
  const s = (stats.data ?? {}) as Record<string, number>;
  const { settings } = await getContent();
  const money = (n: number) => formatMoney(n, settings.currency);

  const tiles: [string, string | number, string?][] = [
    ['Cotizaciones nuevas', s.quotes_new ?? 0, '/admin/cotizaciones'],
    ['Citas por atender', s.bookings_pending ?? 0, '/admin/reservas'],
    ['Citas confirmadas', s.bookings_confirmed ?? 0, '/admin/reservas?vista=proximas'],
    ['Clientes nuevos (30 días)', s.new_clients_30d ?? 0, '/admin/clientes'],
    ...(admin ? ([['Ingresos registrados del mes', money(Number(s.revenue_month ?? 0))], ['Depósitos del mes', money(Number(s.deposits_month ?? 0))], ['Mensajes nuevos', s.messages_new ?? 0, '/admin/mensajes']] as [string, string | number, string?][]) : []),
  ];

  return (
    <>
      <PageHead title={`Hola, ${staff!.name.split(' ')[0]}`} description="Lo que necesita atención hoy." />
      {sp['sin-permiso'] && <p className="mb-8 border border-dashed border-line-2 p-4 text-sm text-bone-2">Tu rol no tiene acceso a esa sección.</p>}

      <div className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
        {tiles.map(([label, value, href]) => {
          const body = (
            <>
              <p className="label text-ash">{label}</p>
              <p className="display mt-4 text-4xl">{value}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="border-b border-r border-line p-6 transition-colors hover:bg-ink-2">
              {body}
            </Link>
          ) : (
            <div key={label} className="border-b border-r border-line p-6">
              {body}
            </div>
          );
        })}
      </div>

      <div className="mt-14 grid grid-cols-1 gap-14 xl:grid-cols-2">
        <section className="min-w-0">
          <h2 className="font-display mb-6 text-2xl">Próximos 7 días</h2>
          {upcoming.data?.length ? (
            <ul className="border-t border-line">
              {upcoming.data.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/reservas/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 hover:bg-ink-2">
                    <span>
                      <span className="block first-letter:uppercase">{shortDate(b.starts_at, b.timezone)}</span>
                      <span className="text-sm text-ash">
                        {(b.clients as unknown as { full_name: string } | null)?.full_name} · {cat.service.get(b.service_id)?.name}
                      </span>
                    </span>
                    <BookingBadge status={b.status as BookingStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Sin citas en los próximos 7 días.</Empty>
          )}
        </section>
        <section className="min-w-0">
          <h2 className="font-display mb-6 text-2xl">Cotizaciones recientes</h2>
          {quotes.data?.length ? (
            <ul className="border-t border-line">
              {quotes.data.map((q) => (
                <li key={q.id}>
                  <Link href={`/admin/cotizaciones/${q.id}`} className="flex items-center justify-between gap-4 border-b border-line py-4 hover:bg-ink-2">
                    <span className="min-w-0">
                      <span className="block">
                        {(q.clients as unknown as { full_name: string } | null)?.full_name} <span className="font-mono text-xs text-ash">{q.code}</span>
                      </span>
                      <span className="block truncate text-sm text-ash">{q.description}</span>
                    </span>
                    <QuoteBadge status={q.status as QuoteStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aún no hay cotizaciones.</Empty>
          )}
        </section>
      </div>

      {admin && <Checklist />}
    </>
  );
}

/** Lo que falta confirmar antes de operar al 100 %. Se lee del estado real de la base y del entorno. */
async function Checklist() {
  const db = adminClient()!;
  const [{ data: s }, { data: priv }, { data: locs }, { data: arts }, { data: pricing }, { data: media }, { data: works }, google] = await Promise.all([
    db.from('settings').select('*').eq('id', 1).single(),
    db.from('settings_private').select('notify_email').eq('id', 1).maybeSingle(),
    db.from('locations').select('name, address, hours, maps_url').eq('is_active', true),
    db.from('artists').select('name, years_experience').eq('is_active', true),
    db.from('pricing').select('config').eq('id', 1).maybeSingle(),
    db.from('studio_media').select('category').eq('is_published', true),
    db.from('works').select('image').eq('is_published', true),
    googleConnection(),
  ]);
  const provisional = (works ?? []).filter((w) => (w.image as { provisional?: boolean })?.provisional).length;
  const items: [boolean, string, string][] = [
    [Boolean(s?.schedule_confirmed), 'Horarios de agenda confirmados', '/admin/horarios'],
    [Boolean((pricing?.config as { size_tiers?: unknown[] })?.size_tiers?.length), 'Tarifas de referencia del cotizador', '/admin/tarifas'],
    [Boolean(s?.email), 'Correo público del estudio', '/admin/ajustes'],
    [Boolean(s?.phone || s?.whatsapp), 'Teléfono / WhatsApp confirmado', '/admin/ajustes'],
    [Boolean(priv?.notify_email), 'Correo que recibe avisos de citas y cotizaciones', '/admin/ajustes'],
    [(locs ?? []).every((l) => l.address), 'Dirección de cada sede', '/admin/ajustes'],
    [(locs ?? []).every((l) => (l.hours as unknown[] | null)?.length), 'Horario de atención de cada sede', '/admin/ajustes'],
    [Boolean(s?.cancellation_policy), 'Política de cancelación', '/admin/ajustes'],
    [Boolean(s?.payment_methods), 'Métodos de pago', '/admin/ajustes'],
    [(arts ?? []).every((a) => a.years_experience != null), 'Años de experiencia del artista', '/admin/artistas'],
    [(media ?? []).some((m) => m.category !== 'exterior'), 'Fotos del interior del estudio', '/admin/estudio'],
    [provisional === 0, provisional ? `Reemplazar ${provisional} fotos provisionales del portafolio por originales` : 'Fotos del portafolio en alta resolución', '/admin/portafolio'],
    [Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM), 'Correo transaccional (Resend) configurado', '/admin/integraciones'],
    [Boolean(google), 'Google Calendar conectado (opcional)', '/admin/integraciones'],
    [Boolean(process.env.STRIPE_SECRET_KEY) || !s?.deposit_required, 'Cobro de depósitos en línea (Stripe), si se piden depósitos', '/admin/integraciones'],
  ];
  const done = items.filter(([ok]) => ok).length;
  return (
    <section className="mt-16">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl">Datos por confirmar</h2>
        <span className="font-mono text-sm text-ash">
          {done}/{items.length}
        </span>
      </div>
      <p className="mb-6 max-w-2xl text-sm text-ash">El sitio no inventa información: lo que falta aparece como “Por confirmar”. Al completar estos puntos desaparecen esas marcas (o apágalas en Ajustes).</p>
      <ul className="grid border-l border-t border-line md:grid-cols-2">
        {items.map(([ok, label, href]) => (
          <li key={label}>
            <Link href={href} className="flex h-full items-center justify-between gap-4 border-b border-r border-line px-5 py-4 text-sm hover:bg-ink-2">
              <span className={ok ? 'text-ash line-through decoration-ash/40' : 'text-bone'}>{label}</span>
              <Badge tone={ok ? 'line' : 'dashed'}>{ok ? 'Listo' : 'Pendiente'}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
