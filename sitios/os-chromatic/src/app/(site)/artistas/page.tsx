import type { Metadata } from 'next';
import { ArtistIndex } from '@/components/artists/ArtistIndex';
import { getContent, worksByArtist } from '@/lib/data/content';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Artistas', description: 'Artistas de Os Chromatic: especialidades, estilos, obra y reservas.', path: '/artistas' });

export default async function ArtistsPage() {
  const c = await getContent();
  return (
    <>
      <h1 className="sr-only">Artistas de {c.settings.brand_name}</h1>
      <ArtistIndex
        artists={c.artists.map((a) => {
          const works = worksByArtist(c, a.id);
          return {
            slug: a.slug,
            name: a.name,
            artisticName: a.artistic_name,
            specialty: a.specialty,
            styles: a.style_ids.map((id) => c.styles.find((s) => s.id === id)?.name).filter(Boolean).join(' · '),
            works: works.length,
            locations: c.locations.filter((l) => a.location_ids.includes(l.id)).map((l) => l.name).join(' — '),
            portrait: a.portrait,
            backdrop: works[0]?.image ?? null,
          };
        })}
      />
    </>
  );
}
