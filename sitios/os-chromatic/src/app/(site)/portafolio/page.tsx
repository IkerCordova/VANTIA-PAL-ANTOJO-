import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Gallery } from '@/components/portfolio/Gallery';
import { PageIntro } from '@/components/site/PageIntro';
import { getContent, offeredStyles } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { COLOR_LABEL } from '@/lib/labels';
import { pageMeta } from '@/lib/seo';
import { COLOR_MODES } from '@/lib/types';

export const metadata: Metadata = pageMeta({
  title: 'Portafolio',
  description: 'Tatuajes de Os Chromatic: neotradicional, full color, black & grey y ornamental. Filtra por estilo, artista y color.',
  path: '/portafolio',
});

export default async function PortfolioPage() {
  const c = await getContent();
  const styleSlug = (id: string) => c.styles.find((s) => s.id === id)?.slug ?? id;
  const artistSlug = (id: string) => c.artists.find((a) => a.id === id)?.slug ?? id;
  const usedStyles = offeredStyles(c).filter((s) => c.works.some((w) => w.style_ids.includes(s.id)));
  const usedColors = COLOR_MODES.filter((m) => c.works.some((w) => w.color_mode === m));
  return (
    <>
      <PageIntro label="Portafolio" title={<>Obra <span className="display-italic">reciente</span></>} lead="Cada pieza, dibujada para una persona y una zona. Filtra por estilo o color y abre cualquier obra para verla en detalle." />
      <section className="wrap pb-24 md:pb-36">
        <Suspense>
          <Gallery
            items={c.works.map((w) => ({ slug: w.slug, title: w.title, meta: workMeta(c, w), image: w.image, styleSlugs: w.style_ids.map(styleSlug), artistSlug: artistSlug(w.artist_id), color: w.color_mode }))}
            styles={usedStyles.map((s) => ({ value: s.slug, label: s.name }))}
            artists={c.artists.map((a) => ({ value: a.slug, label: a.name }))}
            colors={usedColors.map((m) => ({ value: m, label: COLOR_LABEL[m] }))}
          />
        </Suspense>
      </section>
    </>
  );
}
