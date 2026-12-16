'use server';

import { randomUUID } from 'node:crypto';
import { getContent, getPricing } from '@/lib/data/content';
import { SITE_URL } from '@/lib/env';
import { estimateQuote } from '@/lib/pricing/engine';
import { estimateText, ideaRows, summaryRows, type QuoteSummaryInput } from '@/lib/quote/summary';
import { emailLayout, sendEmail } from '@/lib/server/email';
import { type ActionResult, NOT_CONFIGURED, looksLikeBot, rateLimit, verifyHuman } from '@/lib/server/guard';
import { studioNotifyEmail } from '@/lib/server/studio';
import { adminClient } from '@/lib/supabase/admin';
import { MAX_REFERENCE_BYTES, MAX_REFERENCES, REFERENCE_TYPES, fieldErrors, quoteSchema } from '@/lib/validation';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Entrega URLs firmadas de un solo uso para subir referencias al bucket privado.
 * El navegador sube directo a Storage; el servidor solo autoriza tipo, tamaño y cantidad.
 */
export async function createReferenceUploads(
  files: { type: string; size: number }[],
  folder?: string,
): Promise<ActionResult<{ folder: string; uploads: { path: string; token: string }[] }>> {
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_REFERENCES) return { ok: false, code: 'validation', message: `Puedes subir hasta ${MAX_REFERENCES} imágenes.` };
  for (const f of files) {
    if (!REFERENCE_TYPES.includes(f?.type)) return { ok: false, code: 'validation', message: 'Formato no permitido. Usa JPG, PNG, WebP o HEIC.' };
    if (typeof f.size !== 'number' || f.size <= 0 || f.size > MAX_REFERENCE_BYTES) return { ok: false, code: 'validation', message: 'Cada imagen debe pesar menos de 15 MB.' };
  }
  if (!(await rateLimit('upload', 40, 3600))) return { ok: false, code: 'rate_limited', message: 'Demasiadas subidas desde tu conexión. Intenta más tarde.' };
  const db = adminClient();
  if (!db) return NOT_CONFIGURED;

  const dir = folder && UUID.test(folder) ? folder : randomUUID();
  const uploads: { path: string; token: string }[] = [];
  for (const f of files) {
    const path = `req/${dir}/${randomUUID()}.${EXT[f.type]}`;
    const { data, error } = await db.storage.from('references').createSignedUploadUrl(path);
    if (error || !data) return { ok: false, code: 'server', message: 'No pudimos preparar la subida. Intenta de nuevo.' };
    uploads.push({ path, token: data.token });
  }
  return { ok: true, folder: dir, uploads };
}

export async function submitQuote(input: unknown, meta: { trap?: string; startedAt?: number; turnstile?: string }): Promise<ActionResult<{ code: string; emailed: boolean }>> {
  if (looksLikeBot(meta.trap, meta.startedAt)) return { ok: false, code: 'spam', message: 'No pudimos procesar la solicitud. Recarga la página e intenta de nuevo.' };
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: 'validation', message: 'Revisa los campos marcados.', fields: fieldErrors(parsed.error) };
  if (!(await rateLimit('quote', 6, 3600))) return { ok: false, code: 'rate_limited', message: 'Recibimos varias solicitudes desde tu conexión. Intenta de nuevo en una hora o escríbenos por WhatsApp.' };
  if (!(await verifyHuman(meta.turnstile))) return { ok: false, code: 'spam', message: 'No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.' };

  const db = adminClient();
  if (!db) return NOT_CONFIGURED;
  const q = parsed.data;
  const [content, pricing] = await Promise.all([getContent(), getPricing()]);
  const { settings } = content;
  if (!settings.quotes_enabled) return { ok: false, code: 'unavailable', message: 'El estudio no está recibiendo cotizaciones en línea por ahora. Escríbenos por WhatsApp o Instagram.' };

  // Solo se aceptan referencias a catálogos y archivos que existen.
  const style = q.styleId ? content.styles.find((s) => s.id === q.styleId) : null;
  const artist = q.artistId ? content.artists.find((a) => a.id === q.artistId) : null;
  const location = q.locationId ? content.locations.find((l) => l.id === q.locationId) : null;
  const work = q.referenceWork ? content.works.find((w) => w.slug === q.referenceWork) : null;
  if ((q.styleId && !style) || (q.artistId && !artist) || (q.locationId && !location)) return { ok: false, code: 'validation', message: 'Alguna opción ya no está disponible. Recarga la página.' };

  const refs = await existingReferences(db, q.references);

  // El estimado se recalcula aquí con las tarifas vigentes; nunca se confía en el del navegador.
  const estimate = estimateQuote(q, pricing, { style: style?.name, artist: artist?.name });

  const { data: clientId, error: clientError } = await db.rpc('upsert_client', { p_full_name: q.name, p_email: q.email, p_phone: q.phone, p_instagram: q.instagram, p_marketing: false });
  if (clientError || !clientId) return { ok: false, code: 'server', message: 'No pudimos guardar tu solicitud. Intenta de nuevo en unos minutos.' };

  const { data: row, error } = await db
    .from('quote_requests')
    .insert({
      client_id: clientId,
      style_id: style?.id ?? null,
      body_zone: q.zone,
      body_zone_other: q.zone === 'other' ? q.zoneOther : null,
      size: q.size,
      width_cm: q.widthCm,
      height_cm: q.heightCm,
      complexity: q.complexity,
      color: q.color,
      artist_id: artist?.id ?? null,
      location_id: location?.id ?? null,
      preferred_date: q.preferredDate,
      flexible_dates: q.flexibleDates,
      budget_min: q.budgetMin,
      budget_max: q.budgetMax,
      description: work ? `${q.description}\n\n[Referencia del portafolio: ${work.title} · ${SITE_URL}/portafolio/${work.slug}]` : q.description,
      title: q.title || null,
      desired_result: q.desiredResult || null,
      notes: q.notes || null,
      body_side: q.bodySide,
      reference_paths: refs,
      estimate: estimate.kind === 'estimate' ? { ...estimate, shown_to_client: settings.show_estimates, pricing } : null,
    })
    .select('id, code')
    .single();
  if (error || !row) return { ok: false, code: 'server', message: 'No pudimos guardar tu solicitud. Intenta de nuevo en unos minutos.' };

  const summary: QuoteSummaryInput = {
    styleName: style?.name ?? null,
    zone: q.zone,
    zoneOther: q.zoneOther,
    bodySide: q.bodySide,
    size: q.size,
    widthCm: q.widthCm,
    heightCm: q.heightCm,
    complexity: q.complexity,
    color: q.color,
    artistName: artist?.name ?? null,
    locationName: location?.name ?? null,
    preferredDate: q.preferredDate,
    flexibleDates: q.flexibleDates,
    budgetMin: q.budgetMin,
    budgetMax: q.budgetMax,
    description: q.description,
    title: q.title || null,
    desiredResult: q.desiredResult || null,
    notes: q.notes || null,
    referenceCount: refs.length,
    referenceWork: work?.title ?? null,
  };
  const rows = [...ideaRows(summary), ...summaryRows(summary, settings.currency)];
  const est = estimateText(estimate, settings.show_estimates);

  const [clientMail] = await Promise.allSettled([
    sendEmail({
      to: q.email,
      subject: `Recibimos tu solicitud ${row.code}`,
      ...emailLayout({
        brand: settings.brand_name,
        preheader: `Folio ${row.code}`,
        title: `Folio ${row.code}`,
        intro: `Hola ${q.name.split(' ')[0]}, recibimos tu idea. El artista la revisará y te responderá con una propuesta y precio final.`,
        rows: [...rows, ...(est ? ([['Estimado preliminar', est]] as [string, string][]) : [])],
        cta: { label: 'Reservar una sesión', href: `${SITE_URL}/reservar?cotizacion=${row.code}` },
        footer: 'El estimado es orientativo: el precio final lo confirma el artista después de revisar tu idea, referencias y zona.',
      }),
    }),
    studioNotifyEmail().then((to) =>
      to
        ? sendEmail({
            to,
            replyTo: q.email,
            subject: `Nueva cotización ${row.code} · ${q.title || q.name}`,
            ...emailLayout({
              brand: settings.brand_name,
              preheader: q.description.slice(0, 90),
              title: `Cotización ${row.code}`,
              intro: q.description,
              rows: [['Cliente', q.name], ['Correo', q.email], ['Teléfono', q.phone || '—'], ['Instagram', q.instagram ? `@${q.instagram}` : '—'], ...rows, ...(est ? ([['Estimado mostrado', est]] as [string, string][]) : [])],
              cta: { label: 'Abrir en el panel', href: `${SITE_URL}/admin/cotizaciones/${row.id}` },
            }),
          })
        : null,
    ),
  ]);

  return { ok: true, code: row.code, emailed: clientMail.status === 'fulfilled' && clientMail.value.sent };
}

/** Filtra las rutas a archivos que de verdad se subieron. */
async function existingReferences(db: NonNullable<ReturnType<typeof adminClient>>, paths: string[]) {
  if (!paths.length) return [];
  const byDir = new Map<string, string[]>();
  for (const p of paths) {
    const dir = p.slice(0, p.lastIndexOf('/'));
    byDir.set(dir, [...(byDir.get(dir) ?? []), p]);
  }
  const ok: string[] = [];
  for (const [dir, list] of byDir) {
    const { data } = await db.storage.from('references').list(dir, { limit: 100 });
    const names = new Set((data ?? []).map((f) => `${dir}/${f.name}`));
    ok.push(...list.filter((p) => names.has(p)));
  }
  return ok;
}
