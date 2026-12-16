import 'server-only';
import { unstable_cache } from 'next/cache';
import { ARTISTS, FAQS, LOCATIONS, SERVICES, SETTINGS, STUDIO_MEDIA, STYLES, WORKS } from '@/content/seed';
import { EMPTY_PRICING, pricingConfigSchema, type PricingConfig } from '../pricing/engine';
import { publicClient } from '../supabase/public';
import type { Artist, Faq, Location, Review, Service, SiteContent, StudioMedia, StudioSettings, TattooStyle, Work } from '../types';

export const CONTENT_TAG = 'content';

const SEED: SiteContent = {
  settings: SETTINGS,
  locations: LOCATIONS,
  artists: ARTISTS,
  styles: STYLES,
  works: WORKS,
  studioMedia: STUDIO_MEDIA,
  reviews: [],
  faqs: FAQS,
  services: SERVICES,
  pricingConfigured: false,
};

async function fetchContent(): Promise<SiteContent> {
  const db = publicClient();
  if (!db) return SEED;

  const [settings, locations, artists, styles, works, media, reviews, faqs, services, pricing] = await Promise.all([
    db.from('settings').select('*').eq('id', 1).maybeSingle(),
    db.from('locations').select('*').eq('is_active', true).order('sort'),
    db.from('artists').select('*').eq('is_active', true).order('sort'),
    db.from('styles').select('*').order('sort'),
    db.from('works').select('*').eq('is_published', true).order('sort').order('created_at', { ascending: false }),
    db.from('studio_media').select('*').eq('is_published', true).order('sort'),
    db.from('reviews').select('*').eq('is_published', true).order('published_at', { ascending: false }),
    db.from('faqs').select('*').eq('is_published', true).order('sort'),
    db.from('services').select('*').eq('is_active', true).order('sort'),
    db.from('pricing').select('config').eq('id', 1).maybeSingle(),
  ]);

  const failed = [settings, locations, artists, styles, works, media, reviews, faqs, services, pricing].find((r) => r.error);
  if (failed?.error) throw new Error(`No se pudo leer el contenido: ${failed.error.message}`);

  const config = pricingConfigSchema.safeParse(pricing.data?.config ?? {});
  return {
    settings: (settings.data as StudioSettings | null) ?? SETTINGS,
    locations: (locations.data ?? []) as Location[],
    artists: (artists.data ?? []) as Artist[],
    styles: (styles.data ?? []) as TattooStyle[],
    works: (works.data ?? []) as Work[],
    studioMedia: (media.data ?? []) as StudioMedia[],
    reviews: (reviews.data ?? []) as Review[],
    faqs: (faqs.data ?? []) as Faq[],
    services: ((services.data ?? []) as Service[]).map((s) => ({ ...s, deposit_amount: s.deposit_amount == null ? null : Number(s.deposit_amount) })),
    pricingConfigured: config.success && config.data.size_tiers.length > 0,
  };
}

/** Contenido público, en caché hasta que el panel lo invalide (revalidateTag('content')). */
export const getContent = unstable_cache(fetchContent, ['site-content-v1'], { tags: [CONTENT_TAG], revalidate: 600 });

export const getPricing = unstable_cache(
  async (): Promise<PricingConfig> => {
    const db = publicClient();
    if (!db) return EMPTY_PRICING;
    const { data } = await db.from('pricing').select('config').eq('id', 1).maybeSingle();
    const parsed = pricingConfigSchema.safeParse(data?.config ?? {});
    return parsed.success ? parsed.data : EMPTY_PRICING;
  },
  ['pricing-v1'],
  { tags: [CONTENT_TAG], revalidate: 600 },
);

/* ── Selectores ─────────────────────────────────────────────────────────── */

export function offeredStyles(c: SiteContent) {
  return c.styles.filter((s) => s.is_offered);
}

export function styleById(c: SiteContent, id: string) {
  return c.styles.find((s) => s.id === id) ?? null;
}

export function artistById(c: SiteContent, id: string | null | undefined) {
  return c.artists.find((a) => a.id === id) ?? null;
}

export function worksByArtist(c: SiteContent, artistId: string) {
  return c.works.filter((w) => w.artist_id === artistId);
}

export function worksByStyle(c: SiteContent, styleId: string) {
  return c.works.filter((w) => w.style_ids.includes(styleId));
}

/**
 * Una obra distinta por estilo cuando se puede (portadas de tarjetas). Se asignan primero los
 * estilos con menos obras, para que no se queden con la misma imagen que otro. `prefer` da
 * prioridad a ciertas obras (p. ej. las de un artista).
 */
export function styleCovers(c: SiteContent, styleIds: string[], prefer: Work[] = []): Map<string, Work> {
  const used = new Set<string>();
  const out = new Map<string, Work>();
  const pools = styleIds.map((id) => ({ id, pool: [...new Map([...prefer.filter((w) => w.style_ids.includes(id)), ...worksByStyle(c, id)].map((w) => [w.id, w])).values()] }));
  for (const { id, pool } of [...pools].sort((a, b) => a.pool.length - b.pool.length)) {
    const pick = pool.find((w) => !used.has(w.id)) ?? pool[0];
    if (pick) {
      used.add(pick.id);
      out.set(id, pick);
    }
  }
  return out;
}

export function artistsByStyle(c: SiteContent, styleId: string) {
  return c.artists.filter((a) => a.style_ids.includes(styleId));
}

export function relatedWorks(c: SiteContent, work: Work, limit = 4) {
  return c.works
    .filter((w) => w.id !== work.id)
    .map((w) => ({ w, score: w.style_ids.filter((s) => work.style_ids.includes(s)).length * 2 + (w.artist_id === work.artist_id ? 1 : 0) + (w.color_mode === work.color_mode ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.w.sort - b.w.sort)
    .slice(0, limit)
    .map(({ w }) => w);
}

/** Respuestas de preguntas que dependen de los Ajustes del estudio. null = por confirmar. */
export function faqAnswer(faq: Faq, s: StudioSettings, money: (n: number) => string): string | null {
  if (faq.answer) return faq.answer;
  switch (faq.key) {
    case 'deposit':
      if (!s.deposit_required) return null;
      if (s.deposit_amount == null) return 'Sí. El estudio pide un depósito para apartar tu fecha; el monto se indica al reservar.';
      return s.deposit_type === 'percent'
        ? `Sí. Para apartar tu fecha se pide un depósito del ${s.deposit_amount}% del servicio. Se descuenta del total.`
        : `Sí. Para apartar tu fecha se pide un depósito de ${money(s.deposit_amount)}. Se descuenta del total.`;
    case 'payment_methods':
      return s.payment_methods;
    case 'reschedule':
      return s.cancellation_policy
        ? `Sí. Escríbenos con tu folio y el estudio te propone una nueva fecha. ${s.cancellation_policy}`
        : null;
    default:
      return null;
  }
}

export type { Artist, Location, Service, StudioMedia, TattooStyle, Work };
