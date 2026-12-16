import Link from 'next/link';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { artistById, relatedWorks } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { BODY_ZONE_LABEL, COLOR_LABEL } from '@/lib/labels';
import type { SiteContent, Work } from '@/lib/types';
import { FullscreenButton } from './FullscreenButton';
import { WorkNav } from './WorkNav';

/**
 * La obra a pantalla completa. Se usa en el visor superpuesto sobre la galería y en la página
 * propia de cada pieza. La imagen ocupa la altura de la pantalla sobre un halo de su propio
 * color; la ficha reúne artista, estilo, zona, descripción y la petición de un diseño similar.
 * Se recorre con flechas, con el teclado (← →) o deslizando la imagen en táctil.
 */
export function WorkViewer({ c, work, inModal = false }: { c: SiteContent; work: Work; inModal?: boolean }) {
  const artist = artistById(c, work.artist_id);
  const styles = work.style_ids.map((id) => c.styles.find((s) => s.id === id)).filter(Boolean) as SiteContent['styles'];
  const related = relatedWorks(c, work, 4);
  const index = c.works.findIndex((w) => w.id === work.id);
  const prev = c.works[(index - 1 + c.works.length) % c.works.length];
  const next = c.works[(index + 1) % c.works.length];
  const similar = new URLSearchParams({
    referencia: work.slug,
    ...(styles[0] ? { estilo: styles[0].slug } : {}),
    ...(work.color_mode ? { color: work.color_mode } : {}),
    ...(work.body_zone ? { zona: work.body_zone } : {}),
    ...(artist ? { artista: artist.slug } : {}),
  });
  const glow = work.image.color && work.image.color !== '#080808' ? work.image.color : '#2a1630';

  const facts: [string, React.ReactNode][] = [
    ['Estilo', styles.length ? styles.map((s, i) => (<span key={s.id}>{i > 0 && ', '}<Link href={`/estilos?estilo=${s.slug}`} className="link">{s.name}</Link></span>)) : null],
    ['Zona del cuerpo', work.body_zone ? BODY_ZONE_LABEL[work.body_zone] : null],
    ['Color', work.color_mode ? COLOR_LABEL[work.color_mode] : null],
    ['Tiempo aproximado', work.session_hours ? `${work.session_hours} h${work.sessions && work.sessions > 1 ? ` en ${work.sessions} sesiones` : ''}` : null],
    ['Estado', work.is_healed ? 'Cicatrizado' : null],
  ];
  const zone = `obra-${work.slug}`;
  const Title = inModal ? 'h2' : 'h1';

  return (
    <article className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      {c.works.length > 1 && <WorkNav prev={`/portafolio/${prev.slug}`} next={`/portafolio/${next.slug}`} replace={inModal} zone={zone} />}

      <div className="lg:col-span-8">
        <div
          data-fullscreen={zone}
          data-swipe={zone}
          className="relative flex max-h-[72svh] min-h-[42svh] items-center justify-center overflow-hidden bg-ink-2 md:aspect-auto! md:h-[calc(100svh-var(--header-h)-56px)] md:max-h-none [&:fullscreen]:h-screen"
          style={{ aspectRatio: `${work.image.width} / ${work.image.height}` }}
        >
          <div aria-hidden className="absolute inset-0 scale-125 opacity-60 blur-3xl" style={{ background: `radial-gradient(50% 50% at 50% 50%, ${glow}, transparent 75%)` }} />
          <div className="relative h-full w-full">
            <Img media={work.image} fill priority sizes="(min-width: 1024px) 64vw, 100vw" className="bg-transparent!" imgClassName="object-contain!" />
          </div>
          <div className="absolute top-4 right-4 z-10">
            <FullscreenButton target={zone} />
          </div>
          {c.works.length > 1 && (
            <>
              <Link
                href={`/portafolio/${prev.slug}`}
                scroll={false}
                replace={inModal}
                aria-label={`Obra anterior: ${prev.title}`}
                className="glass absolute top-1/2 left-3 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-bone transition-transform hover:scale-105 md:left-5"
              >
                <Icon name="arrowLeft" size={18} />
              </Link>
              <Link
                href={`/portafolio/${next.slug}`}
                scroll={false}
                replace={inModal}
                aria-label={`Obra siguiente: ${next.title}`}
                className="glass absolute top-1/2 right-3 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-bone transition-transform hover:scale-105 md:right-5"
              >
                <Icon name="arrow" size={18} />
              </Link>
            </>
          )}
          <p className="index absolute bottom-4 left-4 z-10 text-bone-2">
            {String(index + 1).padStart(2, '0')} / {String(c.works.length).padStart(2, '0')}
          </p>
        </div>
        {work.extra_images.map((m) => (
          <div key={m.path} className="relative mt-4 overflow-hidden" style={{ aspectRatio: `${m.width} / ${m.height}` }}>
            <Img media={m} fill sizes="(min-width: 1024px) 64vw, 100vw" />
          </div>
        ))}
      </div>

      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)]">
          <p className="label text-ash">{workMeta(c, work)}</p>
          <Title className="display mt-5 text-[clamp(2.6rem,4.4vw,4.6rem)]">{work.title}</Title>
          {artist && (
            <Link href={`/artistas/${artist.slug}`} className="group mt-8 flex items-center gap-4 border-y border-line py-4">
              {artist.portrait && (
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <Img media={artist.portrait} fill sizes="48px" />
                </span>
              )}
              <span className="flex flex-col">
                <span className="label text-ash">Artista</span>
                <span className="text-lg">{artist.name}</span>
              </span>
              <span className="ml-auto text-ash transition-colors group-hover:text-bone">
                <ArrowSwap size={16} />
              </span>
            </Link>
          )}
          {work.description && <p className="mt-6 text-lg leading-relaxed text-bone-2">{work.description}</p>}
          <dl className="mt-8 border-t border-line">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 border-b border-line py-3.5">
                  <dt className="label text-ash">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-8 flex flex-col gap-3">
            <Link href={`/cotizar?${similar}`} className="btn btn-solid" data-magnetic="0.15">
              <span data-magnetic-inner className="flex items-center gap-3">
                Solicitar un diseño similar <ArrowSwap />
              </span>
            </Link>
            {artist?.accepts_bookings && (
              <Link href={`/reservar?artista=${artist.slug}`} className="btn btn-line">
                Reservar con {artist.name.split(' ')[0]}
              </Link>
            )}
          </div>
          <p className="label mt-6 hidden text-ash lg:block">← → para recorrer la galería</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="lg:col-span-12" aria-labelledby={`rel-${work.slug}`}>
          <h3 id={`rel-${work.slug}`} className="label mb-6 border-t border-line pt-10 text-ash">
            Obras relacionadas
          </h3>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
            {related.map((w) => (
              <li key={w.id}>
                <Link href={`/portafolio/${w.slug}`} scroll={false} replace={inModal} data-cursor="ver" className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Img media={w.image} fill sizes="(min-width: 768px) 22vw, 48vw" imgClassName="transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-105" />
                  </div>
                  <p className="display-italic mt-3 text-xl">{w.title}</p>
                  <p className="label mt-1 text-ash">{workMeta(c, w, { zone: false })}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
