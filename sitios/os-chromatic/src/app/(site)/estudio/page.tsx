import type { Metadata } from 'next';
import Link from 'next/link';
import { PageIntro } from '@/components/site/PageIntro';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { DragScroller } from '@/components/ui/DragScroller';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { EXPERIENCIA } from '@/content/experiencia';
import { HIGIENE, MANIFIESTO } from '@/content/guias';
import { getContent } from '@/lib/data/content';
import { STUDIO_MEDIA_LABEL } from '@/lib/labels';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'El estudio',
  description: 'Chromatic Ink Custom Tattoos: el espacio, la experiencia del cliente, materiales, higiene y seguridad.',
  path: '/estudio',
});

export default async function StudioPage() {
  const c = await getContent();
  const s = c.settings;
  const sponsors = [...new Set(c.artists.flatMap((a) => a.sponsors))];
  const [lead] = c.studioMedia;
  const missing = (['reception', 'station', 'private', 'equipment'] as const).filter((k) => !c.studioMedia.some((m) => m.category === k));
  const artist = c.artists[0] ?? null;
  const obra = c.works.filter((w) => !artist || w.artist_id === artist.id).slice(0, 3);

  // Documental por capítulos: solo material real (fotos del estudio, retrato, obra publicada, datos del estudio).
  type Chapter = { key: string; title: string; caption: string; body: React.ReactNode; wide?: boolean };
  const chapters: Chapter[] = [
    // La primera foto abre la página (Cap. 00); las demás son capítulos.
    ...c.studioMedia.slice(1).map((m) => ({
      key: m.id,
      title: STUDIO_MEDIA_LABEL[m.category],
      caption: m.caption ?? '',
      wide: m.image.width > m.image.height,
      body: <Img media={m.image} fill sizes="(min-width: 768px) 60vh, 84vw" imgClassName="pointer-events-none" />,
    })),
    ...(artist?.portrait
      ? [
          {
            key: 'artista',
            title: 'El artista',
            caption: `${artist.name} — ${MANIFIESTO.frase.join(' ')}`,
            body: <Img media={artist.portrait} fill sizes="(min-width: 768px) 46vh, 84vw" imgClassName="pointer-events-none" />,
          },
        ]
      : []),
    ...(obra.length
      ? [
          {
            key: 'obra',
            title: 'La obra',
            caption: obra.map((w) => w.title).join(' · '),
            wide: true,
            body: (
              <div className="absolute inset-0 grid grid-cols-3 gap-1">
                {obra.map((w) => (
                  <div key={w.id} className="relative overflow-hidden">
                    <Img media={w.image} fill sizes="(min-width: 768px) 22vh, 28vw" imgClassName="pointer-events-none" />
                  </div>
                ))}
              </div>
            ),
          },
        ]
      : []),
    ...(sponsors.length
      ? [
          {
            key: 'materiales',
            title: 'Materiales',
            caption: `Marcas que patrocinan el trabajo de ${artist?.name ?? s.brand_name}.`,
            body: (
              <ul className="absolute inset-0 grid content-center gap-3 p-8">
                {sponsors.map((x) => (
                  <li key={x} className="display text-[clamp(1.6rem,3.4vh,2.6rem)] leading-tight">
                    {x}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    {
      key: 'higiene',
      title: 'Higiene',
      caption: 'Estándares que puedes observar y exigir en tu sesión.',
      body: (
        <div className="absolute inset-0 flex flex-col justify-between p-8">
          <p className="display text-[clamp(5rem,14vh,9rem)] leading-none">{String(HIGIENE.estandares.length).padStart(2, '0')}</p>
          <p className="display-italic text-2xl leading-tight">estándares de un solo uso, barrera y limpieza.</p>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageIntro label="El estudio" title={<>{s.studio_name ?? s.brand_name} <span className="display-italic">Custom tattoos</span></>} lead={s.description} />

      {lead && (
        <section className="pb-20 md:pb-28" aria-label="Apertura">
          <figure className="wrap">
            <div data-reveal="mask" className="relative aspect-[16/10] overflow-hidden md:aspect-[21/9]">
              <div data-parallax="0.1" className="absolute -inset-y-[8%] inset-x-0">
                <Img media={lead.image} fill priority sizes="100vw" />
              </div>
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(8,8,8,.7),transparent_45%)]" />
              <p className="label absolute bottom-5 left-5 text-bone-2 md:bottom-8 md:left-8">Cap. 00 · {STUDIO_MEDIA_LABEL[lead.category]}</p>
            </div>
          </figure>
        </section>
      )}

      {/* Documental */}
      <section className="pb-24 md:pb-36" aria-labelledby="documental">
        <div className="wrap mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="label mb-6 text-ash">Documental</p>
            <h2 id="documental" className="display text-[clamp(2.8rem,6vw,6rem)] leading-[0.92]" data-split>
              Dentro <span className="display-italic">del estudio</span>
            </h2>
          </div>
          <p className="label text-ash">Arrastra · {String(chapters.length).padStart(2, '0')} capítulos</p>
        </div>
        <DragScroller label="Capítulos del estudio">
          {chapters.map((ch, i) => (
            <figure key={ch.key} className="w-[84vw] shrink-0 snap-start sm:w-auto">
              <div className={`grain relative h-[56vh] overflow-hidden bg-ink-2 md:h-[62vh] ${ch.wide ? 'aspect-[4/5] sm:aspect-[5/4]' : 'aspect-[4/5]'}`}>
                {ch.body}
                <span aria-hidden className="label absolute top-4 left-4 z-10 bg-ink/60 px-2 py-1 text-bone-2 backdrop-blur-sm">
                  Cap. {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <figcaption className="mt-4 max-w-[46ch]">
                <p className="display-italic text-2xl">{ch.title}</p>
                {ch.caption && <p className="mt-1.5 text-sm leading-relaxed text-ash">{ch.caption}</p>}
              </figcaption>
            </figure>
          ))}
          {missing.length > 0 && s.show_pending && (
            <figure className="w-[84vw] shrink-0 snap-start sm:w-auto">
              <div className="grid h-[56vh] aspect-[4/5] place-items-center border border-dashed border-line-2 p-8 text-center md:h-[62vh]">
                <Pending show>Fotos de {missing.map((m) => STUDIO_MEDIA_LABEL[m].toLowerCase()).join(', ')} por confirmar</Pending>
              </div>
              <figcaption className="mt-4">
                <p className="display-italic text-2xl text-ash">Próximos capítulos</p>
              </figcaption>
            </figure>
          )}
        </DragScroller>
      </section>

      {/* La experiencia (adelanto) */}
      <section className="border-y border-line bg-ink-2" aria-labelledby="experiencia">
        <div className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="label mb-6 text-ash">La experiencia</p>
            <h2 id="experiencia" className="display text-[clamp(2.6rem,5vw,5rem)]" data-split>
              Del primer boceto <span className="display-italic">al cuidado final</span>
            </h2>
            <Link href="/experiencia" className="btn btn-line mt-10" data-magnetic="0.2">
              <span>Recorrer la experiencia</span> <ArrowSwap />
            </Link>
          </div>
          <ol className="grid grid-cols-2 gap-px self-end bg-line sm:grid-cols-3 lg:col-span-6 lg:col-start-7" data-stagger>
            {EXPERIENCIA.map((e) => (
              <li key={e.id} className="flex flex-col bg-ink-2 p-6">
                <span className="index text-ash">{e.n}</span>
                <span className="display-italic mt-10 text-2xl">{e.nombre}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="higiene" className="scroll-mt-24 border-t border-line" aria-labelledby="higiene-titulo">
        <div className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="label mb-6 text-ash">Higiene y seguridad</p>
            <h2 id="higiene-titulo" className="display text-[clamp(2.6rem,5vw,5rem)]" data-split>
              Estándares <span className="display-italic">que puedes exigir</span>
            </h2>
            <p className="mt-6 text-bone-2">{HIGIENE.intro}</p>
          </div>
          <ul className="grid gap-px self-start bg-line sm:grid-cols-2 lg:col-span-7 lg:col-start-6" data-stagger>
            {HIGIENE.estandares.map((e) => (
              <li key={e.titulo} className="bg-ink p-7">
                <Icon name="check" size={18} className="text-bone" />
                <p className="mt-5 text-lg">{e.titulo}</p>
                <p className="mt-2 text-sm leading-relaxed text-ash">{e.texto}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="wrap pb-24 md:pb-32">
          <div className="grid gap-8 border border-line p-7 md:grid-cols-12 md:p-12">
            <div className="md:col-span-5">
              <p className="label flex items-center gap-3 text-bone">
                <Icon name="alert" size={16} /> Antes de tu cita
              </p>
              <h3 className="display-italic mt-5 text-3xl leading-tight">{HIGIENE.consultar.titulo}</h3>
            </div>
            <ul className="md:col-span-7">
              {HIGIENE.consultar.puntos.map((p) => (
                <li key={p} className="flex gap-4 border-b border-line py-4 text-bone-2 first:pt-0">
                  <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 bg-bone" />
                  {p}
                </li>
              ))}
              <li className="pt-5 text-sm text-ash">{HIGIENE.consultar.nota}</li>
            </ul>
          </div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href="/cuidados" className="btn btn-solid">
              Guía de cuidados <Icon name="arrow" size={16} />
            </Link>
            <Link href="/contacto" className="btn btn-line">
              Ubicación y contacto
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
