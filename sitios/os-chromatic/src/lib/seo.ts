import type { Metadata } from 'next';
import { SITE_URL } from './env';
import { mediaSrc } from './media';
import type { SiteContent } from './types';

/** Imagen para redes por defecto (public/og.jpg, 1200×630). */
export const DEFAULT_OG = { url: `${SITE_URL}/og.jpg`, width: 1200, height: 630, alt: 'Os Chromatic · Custom tattoos en Tepic y Guadalajara' };

const abs = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path}`);

/** Metadatos por página con Open Graph coherente. */
export function pageMeta({ title, description, path, image }: { title: string; description: string; path: string; image?: string }): Metadata {
  const social = `${title} · Os Chromatic`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'es_MX',
      siteName: 'Os Chromatic',
      url: path,
      title: social,
      description,
      images: [image ? { url: abs(image) } : DEFAULT_OG],
    },
    twitter: { card: 'summary_large_image', title: social, description, images: [image ? abs(image) : DEFAULT_OG.url] },
  };
}

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Datos estructurados schema.org/TattooParlor. Solo incluye datos confirmados:
 * sin dirección, teléfono u horario mientras el estudio no los capture.
 */
export function businessJsonLd(c: SiteContent) {
  const s = c.settings;
  const sameAs = [s.instagram_url, s.tiktok_url, s.threads_url, s.facebook_url].filter(Boolean);
  const branches = c.locations.map((l) => ({
    '@type': 'TattooParlor',
    '@id': `${SITE_URL}/#sede-${l.slug}`,
    name: `${s.brand_name} · ${l.name}`,
    url: `${SITE_URL}/contacto`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: l.city,
      addressRegion: l.state,
      addressCountry: 'MX',
      ...(l.address ? { streetAddress: l.address } : {}),
    },
    ...(l.lat != null && l.lng != null ? { geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng } } : {}),
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.hours?.length
      ? { openingHoursSpecification: l.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY[h.weekday], opens: h.open, closes: h.close })) }
      : {}),
  }));
  const featured = c.works.find((w) => w.is_featured) ?? c.works[0];
  return {
    '@context': 'https://schema.org',
    '@type': 'TattooParlor',
    '@id': `${SITE_URL}/#estudio`,
    name: s.brand_name,
    ...(s.studio_name ? { alternateName: `${s.studio_name} Custom Tattoos` } : {}),
    description: s.description,
    url: SITE_URL,
    ...(featured ? { image: abs(mediaSrc(featured.image)) } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(s.whatsapp ? { telephone: `+${s.whatsapp}` } : {}),
    sameAs,
    areaServed: c.locations.map((l) => ({ '@type': 'City', name: `${l.city}, ${l.state}` })),
    founder: c.artists.slice(0, 1).map((a) => ({ '@type': 'Person', name: a.name, alternateName: a.artistic_name, jobTitle: 'Tatuador' }))[0],
    subOrganization: branches,
    ...(c.reviews.length
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: (c.reviews.reduce((n, r) => n + r.rating, 0) / c.reviews.length).toFixed(1),
            reviewCount: c.reviews.length,
          },
        }
      : {}),
  };
}
