import type { MetadataRoute } from 'next';
import { getContent } from '@/lib/data/content';
import { SITE_URL } from '@/lib/env';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getContent();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'monthly') => ({ url: `${SITE_URL}${path}`, priority, changeFrequency });
  return [
    page('/', 1, 'weekly'),
    page('/portafolio', 0.9, 'weekly'),
    page('/cotizar', 0.9),
    ...(c.settings.booking_enabled ? [page('/reservar', 0.8)] : []),
    page('/artistas', 0.7),
    page('/estilos', 0.7),
    page('/experiencia', 0.6),
    page('/ink-lab', 0.5),
    page('/estudio', 0.6),
    page('/cuidados', 0.6),
    page('/contacto', 0.7),
    page('/privacidad', 0.2, 'yearly'),
    ...c.artists.map((a) => page(`/artistas/${a.slug}`, 0.7)),
    ...c.works.map((w) => page(`/portafolio/${w.slug}`, 0.6)),
  ];
}
