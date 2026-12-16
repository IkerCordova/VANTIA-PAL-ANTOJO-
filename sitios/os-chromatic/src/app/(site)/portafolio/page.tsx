import type { Metadata } from 'next';
import Link from 'next/link';
import { Exhibition } from '@/components/portfolio/Exhibition';
import { Gallery } from '@/components/portfolio/Gallery';
import { PageIntro } from '@/components/site/PageIntro';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { artistById, getContent, offeredStyles } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { COLOR_LABEL } from '@/lib/labels';
import { pageMeta } from '@/lib/seo';
import { COLOR_MODES } from '@/lib/types';

export const metadata: Metadata = pageMeta({
  title: 'Galería',
  description: 'Galería de Os Chromatic: tatuajes neotradicionales, full color, black & grey y ornamentales. Filtra por estilo, color y artista y abre cada obra en detalle.',
  path: '/portafolio',
});

export default async function PortfolioPage() {
  const c = await getContent();
  const styleSlug = (id: string) => c.styles.find((s) => s.id === id)?.slug ?? id;
  const artistSlug = (id: string) => c.artists.find((a) => a.id === id)?.slug ?? id;
  // Solo se ofrecen filtros que devuelven obra real publicada.
  const usedStyles = offeredStyles(c).filter((s) => c.works.some((w) => w.style_ids.includes(s.id)));
  const usedColors = COLOR_MODES.filter((m) => c.works.some((w) => w.color_mode === m));
  const featured = c.works.filter((w) => w.is_featured);
  const hall = (featured.length >= 3 ? featured : c.works).slice(0, 8);
  return (
    <>
      <PageIntro
        label="Galería"
        title={
          <>
            Arte <span className="display-italic">en piel</span>
          </>
        }
        lead="Una exposición de obra real del estudio. Recorre la sala, filtra el archivo por estilo, color o artista y abre cada pieza para verla de cerca."
      />
      <Exhibition
        label="Sala principal"
        works={hall.map((w) => ({ slug: w.slug, title: w.title, meta: workMeta(c, w, { zone: false }), artist: artistById(c, w.artist_id)?.name, image: w.image }))}
        intro={
          <>
            <p className="label text-ash">Sala principal</p>
            <div>
              <h2 className="display my-8 text-[clamp(3rem,6vw,6rem)]">
                La pieza <span className="display-italic">y su cuerpo.</span>
              </h2>
              <p className="max-w-sm text-bone-2">Composición que sigue la anatomía, color que se lee de lejos. Desliza para recorrer la sala.</p>
            </div>
            <a href="#archivo" className="label link mt-8 inline-flex items-center gap-3 self-start" data-transition="off">
              Ir al archivo <ArrowSwap name="arrowDown" size={14} />
            </a>
          </>
        }
      />
      <section id="archivo" className="wrap scroll-mt-24 pt-20 pb-24 md:pt-32 md:pb-36" aria-labelledby="archivo-titulo">
        <div className="mb-10 flex flex-col justify-between gap-6 md:mb-14 md:flex-row md:items-end">
          <h2 id="archivo-titulo" className="display text-[clamp(2.8rem,6vw,6rem)]" data-split>
            El <span className="display-italic">archivo</span>
          </h2>
          <Link href="/cotizar" className="label link inline-flex items-center gap-3 self-start md:self-auto">
            ¿No encuentras tu estilo? Diseña tu pieza <ArrowSwap size={14} />
          </Link>
        </div>
        <Gallery
          items={c.works.map((w) => ({
            slug: w.slug,
            title: w.title,
            meta: workMeta(c, w),
            artist: artistById(c, w.artist_id)?.name ?? '',
            description: w.description,
            image: w.image,
            styleSlugs: w.style_ids.map(styleSlug),
            artistSlug: artistSlug(w.artist_id),
            color: w.color_mode,
          }))}
          styles={usedStyles.map((s) => ({ value: s.slug, label: s.name }))}
          artists={c.artists.map((a) => ({ value: a.slug, label: a.name }))}
          colors={usedColors.map((m) => ({ value: m, label: COLOR_LABEL[m] }))}
        />
      </section>
    </>
  );
}
