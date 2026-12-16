import { z } from 'zod';
import { BODY_ZONES, COLOR_MODES, COMPLEXITIES, SIZE_TIERS } from './types';

/** Esquemas compartidos por los formularios (navegador) y las acciones del servidor. */

const name = z.string().trim().min(2, 'Escribe tu nombre.').max(120);
const email = z.email('Revisa tu correo.').trim().toLowerCase().max(200);
const phone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === '' || /^[+\d][\d\s().-]{7,}$/.test(v), 'Revisa el teléfono.')
  .transform((v) => v.replace(/[^\d+]/g, ''));
const instagram = z
  .string()
  .trim()
  .max(60)
  .transform((v) => v.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, ''))
  .refine((v) => v === '' || /^[\w.]{1,30}$/.test(v), 'Revisa tu usuario de Instagram.');
const optionalUuid = z.uuid().nullable().optional().transform((v) => v ?? null);
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida.');

/** Rutas de referencias subidas con URL firmada: req/<uuid>/<uuid>.<ext> */
export const REFERENCE_PATH = /^req\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic|heif)$/;
export const MAX_REFERENCES = 6;
export const MAX_REFERENCE_BYTES = 15 * 1024 * 1024;
export const REFERENCE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

const references = z.array(z.string().regex(REFERENCE_PATH)).max(MAX_REFERENCES).default([]);

export const contactSchema = z.object({
  name,
  email,
  phone: phone.optional().default(''),
  message: z.string().trim().min(10, 'Cuéntanos un poco más (mínimo 10 caracteres).').max(4000),
  consent: z.literal(true, { error: 'Necesitamos tu autorización para responderte.' }),
});

export const quoteSchema = z
  .object({
    styleId: z.string().max(60).nullable(),
    zone: z.enum(BODY_ZONES),
    zoneOther: z.string().trim().max(120).optional().default(''),
    size: z.enum(SIZE_TIERS),
    widthCm: z.number().min(1).max(300).nullable().optional().transform((v) => v ?? null),
    heightCm: z.number().min(1).max(300).nullable().optional().transform((v) => v ?? null),
    complexity: z.enum(COMPLEXITIES),
    color: z.enum(COLOR_MODES),
    artistId: optionalUuid,
    locationId: optionalUuid,
    preferredDate: dateKey.nullable().optional().transform((v) => v ?? null),
    flexibleDates: z.boolean().default(true),
    budgetMin: z.number().min(0).max(10_000_000).nullable().optional().transform((v) => v ?? null),
    budgetMax: z.number().min(0).max(10_000_000).nullable().optional().transform((v) => v ?? null),
    description: z.string().trim().min(10, 'Describe tu idea con al menos 10 caracteres.').max(4000),
    title: z.string().trim().max(120).optional().default(''),
    desiredResult: z.string().trim().max(1500).optional().default(''),
    notes: z.string().trim().max(1500).optional().default(''),
    bodySide: z.enum(['front', 'back']).nullable().optional().transform((v) => v ?? null),
    references,
    referenceWork: z.string().max(120).nullable().optional().transform((v) => v ?? null),
    name,
    email,
    phone: phone.optional().default(''),
    instagram: instagram.optional().default(''),
    adult: z.literal(true, { error: 'Debes confirmar que eres mayor de edad.' }),
    consent: z.literal(true, { error: 'Necesitamos tu autorización para revisar tu solicitud.' }),
  })
  .refine((q) => q.zone !== 'other' || q.zoneOther.length > 1, { path: ['zoneOther'], message: 'Indica la zona.' })
  .refine((q) => q.budgetMin == null || q.budgetMax == null || q.budgetMax >= q.budgetMin, { path: ['budgetMax'], message: 'El máximo debe ser mayor al mínimo.' });

export type QuoteForm = z.input<typeof quoteSchema>;

export const bookingSchema = z.object({
  artistId: z.uuid(),
  serviceId: z.uuid(),
  locationId: z.uuid(),
  /** Inicio en ISO UTC tal como lo devolvió la disponibilidad. */
  startsAt: z.iso.datetime(),
  description: z.string().trim().max(4000).optional().default(''),
  references,
  quoteCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(COT-[2-9A-HJ-NP-Z]{6})?$/, 'Revisa el folio de cotización.')
    .optional()
    .default(''),
  name,
  email,
  phone: phone.refine((v) => v.length >= 8, 'Necesitamos un teléfono para confirmar tu cita.'),
  instagram: instagram.optional().default(''),
  adult: z.literal(true, { error: 'Debes confirmar que eres mayor de edad.' }),
  consent: z.literal(true, { error: 'Necesitamos tu autorización para agendar.' }),
});

export type BookingForm = z.input<typeof bookingSchema>;

export const availabilityQuery = z.object({
  artist: z.uuid(),
  service: z.uuid(),
  location: z.uuid(),
  from: dateKey,
  to: dateKey,
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    out[key] ??= issue.message;
  }
  return out;
}
