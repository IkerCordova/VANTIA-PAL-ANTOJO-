import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StyleExplorer } from '@/components/portfolio/StyleExplorer';
import { PageIntro } from '@/components/site/PageIntro';
import { artistsByStyle, getContent, offeredStyles, worksByStyle } from '@/lib/data/content';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Estilos de tatuaje',
  description: 'Neotradicional, new school, blackwork, black & grey y ornamental: características, nivel de detalle y trabajos de Os Chromatic en cada estilo.',
  path: '/estilos',
});

export default async function StylesPage() {
  const c = await getContent();
  const styles = offeredStyles(c).map((s) => ({
    slug: s.slug,
    id: s.id,
    name: s.name,
    summary: s.summary,
    description: s.description,
    characteristics: s.characteristics,
    detail: s.detail_level,
    artists: artistsByStyle(c, s.id).map((a) => ({ slug: a.slug, name: a.name })),
    works: worksByStyle(c, s.id).map((w) => ({ slug: w.slug, title: w.title, image: w.image })),
  }));
  return (
    <>
      <PageIntro label="Explorador de estilos" title={<>Encuentra <span className="display-italic">tu lenguaje</span></>} lead="Los estilos que trabaja el estudio, con lo que los define, cuánto detalle piden y piezas reales de cada uno." />
      <section className="wrap pb-24 md:pb-36">
        <Suspense>
          <StyleExplorer styles={styles} />
        </Suspense>
      </section>
    </>
  );
}
