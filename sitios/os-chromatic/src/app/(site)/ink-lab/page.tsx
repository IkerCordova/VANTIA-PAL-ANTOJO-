import type { Metadata } from 'next';
import Link from 'next/link';
import { InkLab } from '@/components/inklab/InkLab';
import { COMPOSITIONS } from '@/components/inklab/presets';
import { Img } from '@/components/ui/Img';
import { getContent, offeredStyles, worksByStyle } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Ink Lab',
  description: 'Laboratorio interactivo de Os Chromatic: una escultura de tinta en 3D para explorar pigmento, luz y textura según cada estilo del estudio.',
  path: '/ink-lab',
});

export default async function InkLabPage() {
  const c = await getContent();
  // Solo los estilos que trabaja el estudio y que tienen una composición definida.
  const styles = offeredStyles(c).filter((st) => COMPOSITIONS[st.slug]);

  const works = Object.fromEntries(
    styles.map((st) => {
      const list = worksByStyle(c, st.id).slice(0, 4);
      return [
        st.slug,
        list.length ? (
          <div key={st.slug}>
            <p className="label mb-5 text-ash">Obra real en {st.name}</p>
            <ul className="grid grid-cols-2 gap-3 md:gap-5">
              {list.map((w) => (
                <li key={w.id}>
                  <Link href={`/portafolio/${w.slug}`} scroll={false} data-cursor="ver" className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-ink-2">
                      <Img media={w.image} fill sizes="(min-width: 1024px) 22vw, 45vw" imgClassName="transition-transform duration-1000 ease-[var(--ease-luxe)] group-hover:scale-105" />
                    </div>
                    <p className="display-italic mt-3 text-xl">{w.title}</p>
                    <p className="label mt-1 text-ash">{workMeta(c, w, { zone: false })}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div key={st.slug} className="flex h-full min-h-64 flex-col justify-center border border-line p-8">
            <p className="label text-ash">{st.name}</p>
            <p className="display mt-4 text-3xl">Aún no hay obra publicada en este estilo.</p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ash">Puedes pedirla igual: cuéntale tu idea al artista y te dirá cómo la resolvería.</p>
          </div>
        ),
      ];
    }),
  );

  return <InkLab compositions={styles.map((st) => ({ slug: st.slug, name: st.name }))} works={works} />;
}
