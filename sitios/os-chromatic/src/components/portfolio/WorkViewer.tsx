import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { artistById, relatedWorks } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { BODY_ZONE_LABEL, COLOR_LABEL } from '@/lib/labels';
import type { SiteContent, Work } from '@/lib/types';

/** Ficha inmersiva de una obra. Se usa en la ventana sobre la galería y en la página propia. */
export function WorkViewer({ c, work, inModal = false }: { c: SiteContent; work: Work; inModal?: boolean }) {
  const artist = artistById(c, work.artist_id);
  const styles = work.style_ids.map((id) => c.styles.find((s) => s.id === id)).filter(Boolean) as SiteContent['styles'];
  const related = relatedWorks(c, work, 4);
  const index = c.works.findIndex((w) => w.id === work.id);
  const prev = c.works[(index - 1 + c.works.length) % c.works.length];
  const next = c.works[(index + 1) % c.works.length];
  const similar = new URLSearchParams({ referencia: work.slug, ...(styles[0] ? { estilo: styles[0].slug } : {}), ...(work.color_mode ? { color: work.color_mode } : {}), ...(artist ? { artista: artist.slug } : {}) });

  const facts: [string, React.ReactNode][] = [
    ['Artista', artist ? <Link href={`/artistas/${artist.slug}`} className="link">{artist.name}</Link> : null],
    ['Estilo', styles.length ? styles.map((s, i) => (<span key={s.id}>{i > 0 && ', '}<Link href={`/estilos?estilo=${s.slug}`} className="link">{s.name}</Link></span>)) : null],
    ['Color', work.color_mode ? COLOR_LABEL[work.color_mode] : null],
    ['Zona', work.body_zone ? BODY_ZONE_LABEL[work.body_zone] : null],
    ['Tiempo aproximado', work.session_hours ? `${work.session_hours} h${work.sessions && work.sessions > 1 ? ` en ${work.sessions} sesiones` : ''}` : null],
    ['Estado', work.is_healed ? 'Cicatrizado' : null],
  ];

  return (
    <article className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-7">
        <div className="relative overflow-hidden bg-ink-2" style={{ aspectRatio: `${work.image.width} / ${work.image.height}` }}>
          <Img media={work.image} fill priority sizes="(min-width: 1024px) 58vw, 100vw" />
        </div>
        {work.extra_images.map((m) => (
          <div key={m.path} className="relative mt-4 overflow-hidden" style={{ aspectRatio: `${m.width} / ${m.height}` }}>
            <Img media={m} fill sizes="(min-width: 1024px) 58vw, 100vw" />
          </div>
        ))}
      </div>

      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)]">
          <p className="label text-ash">{workMeta(c, work)}</p>
          {inModal ? (
            <h2 className="display mt-5 text-[clamp(2.8rem,5vw,5rem)]">{work.title}</h2>
          ) : (
            <h1 className="display mt-5 text-[clamp(2.8rem,5vw,5rem)]">{work.title}</h1>
          )}
          {work.description && <p className="mt-6 text-lg leading-relaxed text-bone-2">{work.description}</p>}
          <dl className="mt-10 border-t border-line">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                  <dt className="label text-ash">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-10 flex flex-col gap-3">
            <Link href={`/cotizar?${similar}`} className="btn btn-solid">
              Solicitar un diseño similar <Icon name="arrow" size={16} />
            </Link>
            {artist && (
              <Link href={`/reservar?artista=${artist.slug}`} className="btn btn-line">
                Reservar con {artist.name.split(' ')[0]}
              </Link>
            )}
          </div>
          {c.works.length > 1 && (
            <nav aria-label="Otras obras" className="mt-10 flex justify-between gap-4 border-t border-line pt-6">
              <Link href={`/portafolio/${prev.slug}`} scroll={false} replace={inModal} className="label link flex items-center gap-2 text-bone-2 hover:text-bone">
                <Icon name="arrowLeft" size={14} /> {prev.title}
              </Link>
              <Link href={`/portafolio/${next.slug}`} scroll={false} replace={inModal} className="label link flex items-center gap-2 text-right text-bone-2 hover:text-bone">
                {next.title} <Icon name="arrow" size={14} />
              </Link>
            </nav>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="lg:col-span-12" aria-labelledby={`rel-${work.slug}`}>
          <h3 id={`rel-${work.slug}`} className="label mb-6 border-t border-line pt-10 text-ash">
            Proyectos relacionados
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
