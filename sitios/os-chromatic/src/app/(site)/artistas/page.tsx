import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageIntro } from '@/components/site/PageIntro';
import { Img } from '@/components/ui/Img';
import { getContent } from '@/lib/data/content';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Artistas', description: 'Artistas de Os Chromatic: especialidades, estilos y obra.', path: '/artistas' });

export default async function ArtistsPage() {
  const c = await getContent();
  // Con un solo artista, el directorio es su perfil.
  if (c.artists.length === 1) redirect(`/artistas/${c.artists[0].slug}`);
  return (
    <>
      <PageIntro label="Artistas" title={<>El <span className="display-italic">equipo</span></>} />
      <section className="wrap pb-24 md:pb-36">
        <ul className="grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {c.artists.map((a, i) => (
            <li key={a.id} data-reveal data-delay={String((i % 3) * 0.08)}>
              <Link href={`/artistas/${a.slug}`} data-cursor="ver" className="group block">
                <div className="relative aspect-[3/4] overflow-hidden bg-ink-2">
                  {a.portrait && <Img media={a.portrait} fill sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw" imgClassName="grayscale transition-[filter,transform] duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-105 group-hover:grayscale-0" />}
                </div>
                <p className="display mt-5 text-4xl">{a.name}</p>
                <p className="display-italic text-2xl text-bone-2">{a.artistic_name}</p>
                <p className="label mt-3 text-ash">{a.specialty}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
