import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { updateQuote } from '@/app/actions/admin/crm';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { References } from '@/components/admin/References';
import { QuoteBadge } from '@/components/admin/Status';
import { Icon } from '@/components/ui/Icon';
import { getContent } from '@/lib/data/content';
import { SITE_URL } from '@/lib/env';
import { QUOTE_STATUS_LABEL } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import type { QuoteEstimate } from '@/lib/pricing/engine';
import { estimateText, summaryRows } from '@/lib/quote/summary';
import { adminCatalog, shortDate } from '@/lib/server/admin-data';
import { requireStaff } from '@/lib/server/admin';
import { QUOTE_STATUSES, type QuoteStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Cotización' };

export default async function QuoteDetail({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { db }] = await Promise.all([params, requireStaff()]);
  const { data: q } = await db.from('quote_requests').select('*, clients(id, full_name, email, phone, instagram)').eq('id', id).maybeSingle();
  if (!q) notFound();
  const [cat, { settings }, { data: bookings }] = await Promise.all([adminCatalog(db), getContent(), db.from('bookings').select('id, code, status, starts_at').eq('quote_id', id)]);
  const c = q.clients as { id: string; full_name: string; email: string; phone: string | null; instagram: string | null };
  const rows = summaryRows(
    {
      styleName: cat.style.get(q.style_id ?? '')?.name ?? null,
      zone: q.body_zone,
      zoneOther: q.body_zone_other ?? '',
      bodySide: q.body_side ?? null,
      size: q.size,
      widthCm: q.width_cm,
      heightCm: q.height_cm,
      complexity: q.complexity,
      color: q.color,
      artistName: q.artist_id ? cat.artist.get(q.artist_id)?.name ?? null : null,
      locationName: q.location_id ? cat.location.get(q.location_id)?.name ?? null : null,
      preferredDate: q.preferred_date,
      flexibleDates: q.flexible_dates,
      budgetMin: q.budget_min == null ? null : Number(q.budget_min),
      budgetMax: q.budget_max == null ? null : Number(q.budget_max),
      description: q.description,
      referenceCount: (q.reference_paths ?? []).length,
      referenceWork: null,
    },
    settings.currency,
  );
  const est = estimateText(q.estimate as QuoteEstimate | null, true);
  const shown = (q.estimate as { shown_to_client?: boolean } | null)?.shown_to_client;
  const wa = c.phone ? whatsappLink({ whatsapp: c.phone.replace(/^\+/, '').replace(/^(?!52)(\d{10})$/, '52$1') }, `Hola ${c.full_name.split(' ')[0]}, te escribimos del estudio por tu cotización ${q.code}.`) : null;
  const bookLink = `${SITE_URL}/reservar?cotizacion=${q.code}${q.artist_id ? `&artista=${cat.artist.get(q.artist_id)?.slug}` : ''}`;

  return (
    <>
      <Link href="/admin/cotizaciones" className="label link mb-8 inline-flex items-center gap-2 text-ash">
        <Icon name="arrowLeft" size={14} /> Cotizaciones
      </Link>
      <PageHead title={q.code} description={`Recibida ${shortDate(q.created_at)}`}>
        <QuoteBadge status={q.status as QuoteStatus} />
      </PageHead>
      <div className="grid gap-12">
        <Section title="Idea">
          {q.title && <p className="display text-3xl">{q.title}</p>}
          <p className="whitespace-pre-line text-lg leading-relaxed text-bone-2">{q.description}</p>
          {(q.desired_result || q.notes) && (
            <dl className="grid gap-6 sm:grid-cols-2">
              {q.desired_result && (
                <div>
                  <dt className="label text-ash">Resultado deseado</dt>
                  <dd className="mt-2 whitespace-pre-line leading-relaxed text-bone-2">{q.desired_result}</dd>
                </div>
              )}
              {q.notes && (
                <div>
                  <dt className="label text-ash">Notas del cliente</dt>
                  <dd className="mt-2 whitespace-pre-line leading-relaxed text-bone-2">{q.notes}</dd>
                </div>
              )}
            </dl>
          )}
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="label text-ash">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
          <References db={db} paths={q.reference_paths ?? []} />
        </Section>
        <Section title="Estimado" description="Calculado con las tarifas vigentes al recibir la solicitud.">
          <p className="text-lg">{est ?? 'Sin tarifas configuradas en ese momento: cotización personalizada.'}</p>
          {est && <p className="text-sm text-ash">{shown ? 'El cliente vio este rango.' : 'El rango no se mostró al cliente (estimados ocultos).'}</p>}
        </Section>
        <Section title="Cliente">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link href={`/admin/clientes/${c.id}`} className="link text-xl">
                {c.full_name}
              </Link>
              <p className="mt-1 text-sm text-ash">
                {c.email} · {c.phone ?? 'sin teléfono'} {c.instagram ? `· @${c.instagram}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line">
                  <Icon name="whatsapp" size={16} /> WhatsApp
                </a>
              )}
              <a href={`mailto:${c.email}?subject=${encodeURIComponent(`Tu cotización ${q.code}`)}`} className="btn btn-line">
                <Icon name="mail" size={16} /> Correo
              </a>
            </div>
          </div>
          <p className="text-sm text-ash">
            Enlace para que reserve con este folio: <span className="break-all font-mono text-xs text-bone-2">{bookLink}</span>
          </p>
          {bookings?.length ? (
            <p className="text-sm">
              Citas ligadas:{' '}
              {bookings.map((b) => (
                <Link key={b.id} href={`/admin/reservas/${b.id}`} className="link mr-3">
                  {b.code}
                </Link>
              ))}
            </p>
          ) : null}
        </Section>
        <Section title="Seguimiento">
          <ActionForm action={updateQuote}>
            <input type="hidden" name="id" value={q.id} />
            <div className="grid gap-6 sm:grid-cols-2">
              <Select label="Estado" name="status" defaultValue={q.status} options={QUOTE_STATUSES.map((s) => ({ value: s, label: QUOTE_STATUS_LABEL[s] }))} />
              <Text label={`Precio final (${settings.currency})`} name="final_price" inputMode="decimal" defaultValue={q.final_price ?? ''} />
            </div>
            <Area label="Notas del estudio" name="studio_notes" defaultValue={q.studio_notes ?? ''} hint="Solo las ve el equipo." />
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
