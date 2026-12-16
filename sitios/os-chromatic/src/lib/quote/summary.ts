import { BODY_ZONE_LABEL, COLOR_LABEL, COMPLEXITY_LABEL, SIZE_LABEL } from '../labels';
import { type QuoteEstimate, formatHours, formatMoney } from '../pricing/engine';
import type { BodyZone, ColorMode, Complexity, SizeTier } from '../types';

/** Datos mínimos para describir una solicitud en texto (WhatsApp, correos, panel). */
export interface QuoteSummaryInput {
  styleName: string | null;
  zone: BodyZone;
  zoneOther?: string;
  /** Vista del mapa corporal donde se eligió la zona. */
  bodySide?: 'front' | 'back' | null;
  size: SizeTier;
  widthCm?: number | null;
  heightCm?: number | null;
  complexity: Complexity;
  color: ColorMode;
  artistName: string | null;
  locationName: string | null;
  preferredDate: string | null;
  flexibleDates: boolean;
  budgetMin: number | null;
  budgetMax: number | null;
  description: string;
  title?: string | null;
  desiredResult?: string | null;
  notes?: string | null;
  referenceCount: number;
  referenceWork: string | null;
}

const SIDED: BodyZone[] = ['neck', 'arm', 'upper_arm', 'forearm', 'hand', 'thigh', 'calf', 'leg'];

export function zoneText(q: Pick<QuoteSummaryInput, 'zone' | 'zoneOther' | 'bodySide'>) {
  const base = q.zone === 'other' ? q.zoneOther || BODY_ZONE_LABEL.other : BODY_ZONE_LABEL[q.zone];
  return q.bodySide && SIDED.includes(q.zone) ? `${base} (cara ${q.bodySide === 'front' ? 'frontal' : 'posterior'})` : base;
}

/** Filas de texto libre de la idea (título, resultado deseado y notas), solo las que tienen contenido. */
export function ideaRows(q: Pick<QuoteSummaryInput, 'title' | 'desiredResult' | 'notes'>): [string, string][] {
  return (
    [
      ['Título', q.title],
      ['Resultado deseado', q.desiredResult],
      ['Notas', q.notes],
    ] as [string, string | null | undefined][]
  ).filter((r): r is [string, string] => Boolean(r[1]?.trim()));
}

export function sizeText(q: Pick<QuoteSummaryInput, 'size' | 'widthCm' | 'heightCm'>) {
  const cm = q.widthCm || q.heightCm ? ` (${[q.widthCm, q.heightCm].filter(Boolean).join(' × ')} cm)` : '';
  return `${SIZE_LABEL[q.size]}${cm}`;
}

export function budgetText(q: Pick<QuoteSummaryInput, 'budgetMin' | 'budgetMax'>, currency = 'MXN') {
  if (q.budgetMin == null && q.budgetMax == null) return 'Sin definir';
  if (q.budgetMin != null && q.budgetMax != null) return `${formatMoney(q.budgetMin, currency)} – ${formatMoney(q.budgetMax, currency)}`;
  if (q.budgetMax != null) return `Hasta ${formatMoney(q.budgetMax, currency)}`;
  return `Desde ${formatMoney(q.budgetMin!, currency)}`;
}

export function dateText(q: Pick<QuoteSummaryInput, 'preferredDate' | 'flexibleDates'>) {
  if (!q.preferredDate) return 'Sin fecha definida';
  const [y, m, d] = q.preferredDate.split('-').map(Number);
  const f = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  return q.flexibleDates ? `${f} (flexible)` : f;
}

export function estimateText(e: QuoteEstimate | null, showEstimates: boolean) {
  if (!e || e.kind !== 'estimate' || !showEstimates) return null;
  const parts: string[] = [];
  if (e.min != null && e.max != null) parts.push(`${formatMoney(e.min, e.currency)} – ${formatMoney(e.max, e.currency)}`);
  parts.push(`${formatHours(e.hoursMin, e.hoursMax)} de trabajo`);
  if (e.sessionsMin && e.sessionsMax) parts.push(e.sessionsMin === e.sessionsMax ? `${e.sessionsMin} sesión(es)` : `${e.sessionsMin}–${e.sessionsMax} sesiones`);
  return parts.join(' · ');
}

export function summaryRows(q: QuoteSummaryInput, currency = 'MXN'): [string, string][] {
  return [
    ['Estilo', q.styleName ?? 'Por definir con el artista'],
    ['Zona', zoneText(q)],
    ['Tamaño', sizeText(q)],
    ['Complejidad', COMPLEXITY_LABEL[q.complexity]],
    ['Color', COLOR_LABEL[q.color]],
    ['Artista', q.artistName ?? 'Sin preferencia'],
    ['Sede', q.locationName ?? 'Sin preferencia'],
    ['Fecha', dateText(q)],
    ['Presupuesto', budgetText(q, currency)],
    ['Referencias', [q.referenceCount ? `${q.referenceCount} imagen(es)` : null, q.referenceWork ? `Portafolio: ${q.referenceWork}` : null].filter(Boolean).join(' · ') || 'Ninguna'],
  ];
}

/** Mensaje de WhatsApp con el folio (si existe) y el resumen. */
export function whatsappQuoteText(q: QuoteSummaryInput, opts: { code?: string; estimate?: string | null; currency?: string }) {
  const lines = [opts.code ? `Hola, envié la solicitud de cotización ${opts.code} desde el sitio.` : 'Hola, quiero cotizar un tatuaje:', ''];
  for (const [k, v] of summaryRows(q, opts.currency)) lines.push(`${k}: ${v}`);
  if (opts.estimate) lines.push(`Estimado del sitio: ${opts.estimate}`);
  lines.push('', `Idea${q.title ? ` (${q.title})` : ''}: ${q.description}`);
  if (q.desiredResult) lines.push(`Resultado deseado: ${q.desiredResult}`);
  if (q.notes) lines.push(`Notas: ${q.notes}`);
  if (q.referenceCount && !opts.code) lines.push('', 'Te comparto mis referencias por aquí.');
  return lines.join('\n');
}
