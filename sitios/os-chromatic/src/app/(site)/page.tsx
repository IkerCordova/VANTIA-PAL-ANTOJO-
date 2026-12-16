import type { Metadata } from 'next';
import Link from 'next/link';
import { FeaturedWorks } from '@/components/home/FeaturedWorks';
import { Hero } from '@/components/home/Hero';
import { StyleIndex } from '@/components/home/StyleIndex';
import { INK_BLOB } from '@/components/motion/ink-blob';
import { Accordion } from '@/components/ui/Accordion';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { MANIFIESTO } from '@/content/guias';
import { faqAnswer, getContent, offeredStyles, styleCovers, worksByArtist, worksByStyle } from '@/lib/data/content';
import { citiesLabel, workMeta } from '@/lib/format';
import { instagramHandle } from '@/lib/links';
import { formatMoney } from '@/lib/pricing/engine';
import { STUDIO_MEDIA_LABEL } from '@/lib/labels';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const c = await getContent();
  const s = c.settings;
  const featured = c.works.filter((w) => w.is_featured);
  const showcase = (featured.length >= 3 ? featured : c.works).slice(0, 6);
  const heroWorks = [...featured, ...c.works.filter((w) => !w.is_featured)].slice(0, 3);
  const artist = c.artists[0] ?? null;
  const manifestoImage = c.works.find((w) => w.slug === 'criatura-y-hongos') ?? c.works[1] ?? null;
  const studioPhoto = c.studioMedia[0] ?? null;
  const covers = styleCovers(c, offeredStyles(c).map((st) => st.id));
  const styles = offeredStyles(c).map((st) => {
    const works = worksByStyle(c, st.id);
    return { slug: st.slug, name: st.name, summary: st.summary, count: works.length, image: covers.get(st.id)?.image ?? null };
  });
  const faqs = c.faqs
    .map((f) => ({ f, a: faqAnswer(f, s, (n) => formatMoney(n, s.currency)) }))
    .filter(({ a }) => a)
    .slice(0, 5);

  return (
    <>
      <Hero
        brand={s.brand_name}
        studio={s.studio_name}
        cities={citiesLabel(c)}
        styles={offeredStyles(c).map((st) => st.name)}
        videoUrl={s.hero_video_url}
        works={heroWorks.map((w) => ({ href: `/portafolio/${w.slug}`, title: w.title, meta: workMeta(c, w), image: w.image }))}
      />

      {/* Marquesina de estilos */}
      <div className="overflow-hidden border-y border-line py-5" aria-hidden>
        <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-10 whitespace-nowrap">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['Neotradicional', 'Full color', 'New school', 'Blackwork', 'Black & grey', 'Ornamental', 'Custom tattoos'].map((t) => (
              <span key={`${k}-${t}`} className="display-italic flex items-center gap-10 text-3xl text-bone-2 md:text-4xl">
                {t} <span className="h-1.5 w-1.5 rounded-full bg-ash" />
              </span>
            )),
          )}
        </div>
        <style>{`@keyframes marquee{to{transform:translateX(-50%)}}`}</style>
      </div>

      {/* Manifiesto */}
      <section className="wrap py-24 md:py-40" aria-labelledby="manifiesto">
        <div className="grid gap-12 lg:grid-cols-12">
          <p className="label text-ash lg:col-span-2">{MANIFIESTO.rotulo}</p>
          <h2 id="manifiesto" className="display text-[clamp(3rem,8.5vw,9rem)] lg:col-span-10" data-split>
            {MANIFIESTO.frase[0]} <span className="display-italic">{MANIFIESTO.frase[1]}</span>
            <br />
            {MANIFIESTO.frase[2]}
          </h2>
        </div>
        <div className="mt-16 grid gap-12 md:mt-24 lg:grid-cols-12 lg:gap-8">
          {manifestoImage && (
            <Link href={`/portafolio/${manifestoImage.slug}`} scroll={false} data-cursor="ver" className="block lg:col-span-4 lg:col-start-2">
              <div data-reveal="mask" className="relative aspect-[4/5] overflow-hidden">
                <div data-parallax="0.12" className="absolute -inset-y-[8%] inset-x-0">
                  <Img media={manifestoImage.image} fill sizes="(min-width: 1024px) 30vw, 100vw" />
                </div>
              </div>
              <p className="label mt-4 text-ash">{manifestoImage.title} — {workMeta(c, manifestoImage, { zone: false })}</p>
            </Link>
          )}
          <div className="flex flex-col justify-between gap-12 lg:col-span-5 lg:col-start-7">
            <div className="space-y-6 text-lg leading-relaxed text-bone-2 md:text-xl">
              {MANIFIESTO.parrafos.map((p) => (
                <p key={p} data-reveal>
                  {p}
                </p>
              ))}
            </div>
            <ol className="grid gap-8 border-t border-line pt-10 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3" data-stagger>
              {MANIFIESTO.principios.map((p) => (
                <li key={p.n}>
                  <p className="label text-ash">{p.n}</p>
                  <p className="display-italic mt-3 text-2xl">{p.titulo}</p>
                  <p className="mt-3 text-sm leading-relaxed text-ash">{p.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {showcase.length > 0 && (
        <FeaturedWorks total={c.works.length} works={showcase.map((w) => ({ slug: w.slug, title: w.title, meta: workMeta(c, w), image: w.image }))} />
      )}

      {/* Artista */}
      {artist && (
        <section className="wrap py-24 md:py-40" aria-labelledby="artista">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <p className="label mb-8 text-ash">{c.artists.length > 1 ? 'Artistas' : 'El artista'}</p>
              {artist.portrait && (
                <div data-reveal="mask" className="relative aspect-[4/3.4] overflow-hidden">
                  <Img media={artist.portrait} fill sizes="(min-width: 1024px) 40vw, 100vw" />
                </div>
              )}
            </div>
            <div className="flex flex-col justify-end lg:col-span-6 lg:col-start-7">
              <h2 id="artista" className="display text-[clamp(3.4rem,8vw,8rem)]" data-split>
                {artist.name.replace(/\s+\S+\.?$/, '')}
                <br />
                <span className="display-italic text-bone-2">{artist.artistic_name}</span>
              </h2>
              <p className="label mt-8 text-bone-2">{artist.specialty}</p>
              <div className="mt-8 space-y-4 text-lg leading-relaxed text-bone-2" data-reveal>
                {artist.bio.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-8 text-sm sm:grid-cols-3" data-stagger>
                <div>
                  <dt className="label text-ash">Obras publicadas</dt>
                  <dd className="display mt-2 text-4xl">{worksByArtist(c, artist.id).length}</dd>
                </div>
                <div>
                  <dt className="label text-ash">Estilos</dt>
                  <dd className="display mt-2 text-4xl">{artist.style_ids.length}</dd>
                </div>
                <div>
                  <dt className="label text-ash">Experiencia</dt>
                  <dd className="mt-3">{artist.years_experience != null ? <span className="display text-4xl">{artist.years_experience} años</span> : <Pending show={s.show_pending} />}</dd>
                </div>
              </dl>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href={`/artistas/${artist.slug}`} className="btn btn-line">
                  Ver perfil y obra
                </Link>
                <Link href={`/reservar?artista=${artist.slug}`} className="btn btn-solid">
                  Reservar con {artist.name.split(' ')[0]}
                </Link>
              </div>
              {artist.socials.instagram && (
                <a href={artist.socials.instagram} target="_blank" rel="noopener noreferrer" className="label link mt-8 inline-flex items-center gap-2 self-start text-ash hover:text-bone">
                  <Icon name="instagram" size={14} /> {instagramHandle(artist.socials.instagram)}
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Estilos */}
      {styles.length > 0 && (
        <section className="wrap pb-24 md:pb-40" aria-labelledby="estilos">
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 id="estilos" className="display text-[clamp(2.8rem,6vw,6rem)]" data-split>
              Estilos <span className="display-italic">que trabaja</span>
            </h2>
            <Link href="/estilos" className="label link inline-flex items-center gap-3 self-start md:self-auto">
              Explorador de estilos <Icon name="arrow" size={14} />
            </Link>
          </div>
          <StyleIndex rows={styles} />
        </section>
      )}

      {/* Ink Lab (adelanto: solo CSS; la escena 3D vive en /ink-lab) */}
      <section className="wrap pb-24 md:pb-40" aria-labelledby="inklab">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <Link href="/ink-lab" data-cursor="Entrar" className="group relative block aspect-square overflow-hidden bg-ink lg:col-span-6" aria-label="Entrar al Ink Lab">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_50%,color-mix(in_oklab,var(--color-violet)_22%,transparent),transparent_70%)]" />
            {[
              { cls: 'inset-[14%] motion-safe:animate-[spin_70s_linear_infinite]', bg: 'radial-gradient(circle at 32% 30%, var(--color-orange), transparent 52%), radial-gradient(circle at 70% 68%, var(--color-magenta), transparent 58%), var(--color-violet)' },
              { cls: 'inset-[24%] mix-blend-screen opacity-70 motion-safe:animate-[spin_46s_linear_infinite_reverse]', bg: 'radial-gradient(circle at 60% 30%, var(--color-bone), transparent 35%), radial-gradient(circle at 30% 70%, var(--color-crimson), transparent 60%)' },
            ].map((l, i) => (
              <div
                key={i}
                aria-hidden
                className={`absolute transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-110 ${l.cls}`}
                style={{ background: l.bg, maskImage: INK_BLOB, WebkitMaskImage: INK_BLOB, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }}
              />
            ))}
            <div aria-hidden className="grain absolute inset-0 opacity-40" />
            <span className="label absolute bottom-5 left-5 text-ash">Escultura de tinta · 3D</span>
          </Link>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="label mb-8 text-ash">Ink Lab · Laboratorio interactivo</p>
            <h2 id="inklab" className="display text-[clamp(3rem,6.5vw,6.5rem)]" data-split>
              Pigmento, luz <span className="display-italic">y forma.</span>
            </h2>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-bone-2" data-reveal>
              Una escultura de tinta que reacciona a ti. Cambia su pigmento, su luz y su textura, y descubre cómo se siente cada estilo antes de llevarlo a la piel.
            </p>
            <ol className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-6" data-stagger>
              {['Líquida', 'Granulada', 'Filamentos', 'Sombra'].map((t, i) => (
                <li key={t} className="flex items-baseline gap-3">
                  <span className="index text-ash">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-bone-2">{t}</span>
                </li>
              ))}
            </ol>
            <Link href="/ink-lab" className="btn btn-solid mt-10" data-magnetic data-reveal>
              <span>Entrar al Ink Lab</span>
              <ArrowSwap />
            </Link>
          </div>
        </div>
      </section>

      {/* Cotizador */}
      <section className="relative overflow-hidden border-y border-line bg-ink-2" aria-labelledby="cotizar">
        <div className="wrap grid gap-12 py-24 md:py-32 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="label mb-8 text-ash">Tatuaje a medida</p>
            <h2 id="cotizar" className="display text-[clamp(3rem,7vw,7rem)]" data-split>
              Imagina <span className="display-italic">tu pieza.</span>
            </h2>
            <p className="mt-8 max-w-md text-lg text-bone-2" data-reveal>
              Ocho pasos para configurar tu pieza: estilo, zona en el mapa del cuerpo, tamaño a escala, color y detalle, artista, idea y referencias. Recibes un folio y una estimación orientativa con las tarifas del estudio.
            </p>
            <Link href="/cotizar" className="btn btn-solid mt-10" data-reveal data-magnetic>
              <span>Diseñar mi tatuaje</span>
              <ArrowSwap />
            </Link>
          </div>
          <ol className="grid grid-cols-2 gap-px self-end bg-line sm:grid-cols-4 lg:col-span-6" data-stagger>
            {['Estilo', 'Zona', 'Tamaño', 'Color y detalle', 'Artista y fecha', 'Idea', 'Referencias', 'Envío'].map((t, i) => (
              <li key={t} className="flex aspect-square flex-col justify-between bg-ink-2 p-4">
                <span className="label text-ash">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-sm text-bone-2">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* El estudio */}
      {studioPhoto && (
        <section className="wrap py-24 md:py-40" aria-labelledby="estudio">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1">
              <div data-reveal="mask" className="relative aspect-square overflow-hidden">
                <div data-parallax="0.1" className="absolute -inset-y-[6%] inset-x-0">
                  <Img media={studioPhoto.image} fill sizes="(min-width: 1024px) 50vw, 100vw" />
                </div>
              </div>
              <p className="label mt-4 text-ash">{STUDIO_MEDIA_LABEL[studioPhoto.category]} — {studioPhoto.caption}</p>
            </div>
            <div className="flex flex-col justify-center lg:col-span-5 lg:col-start-8">
              <p className="label mb-8 text-ash">El estudio</p>
              <h2 id="estudio" className="display text-[clamp(3rem,6vw,6rem)]" data-split>
                {s.studio_name ?? s.brand_name}
                <br />
                <span className="display-italic text-bone-2">Custom tattoos</span>
              </h2>
              <p className="mt-8 text-lg leading-relaxed text-bone-2" data-reveal>
                Un espacio de trabajo con estándares de higiene que puedes observar en cada sesión, cuidados claros para después y un proceso de reserva sin sorpresas.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row" data-reveal>
                <Link href="/estudio" className="btn btn-line">
                  Conocer el estudio
                </Link>
                <Link href="/cuidados" className="btn btn-line">
                  Guía de cuidados
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Reseñas (solo reales, desde el panel o Google) */}
      {c.reviews.length > 0 && (
        <section className="wrap pb-24 md:pb-40" aria-labelledby="resenas">
          <h2 id="resenas" className="display mb-12 text-[clamp(2.8rem,6vw,6rem)]" data-split>
            Lo que dicen <span className="display-italic">sus clientes</span>
          </h2>
          <ul className="grid gap-px bg-line md:grid-cols-3" data-stagger>
            {c.reviews.slice(0, 6).map((r) => (
              <li key={r.id} className="flex flex-col gap-6 bg-ink p-8">
                <p className="label text-bone-2" aria-label={`${r.rating} de 5`}>
                  {'★'.repeat(r.rating)}
                  <span className="text-ash">{'★'.repeat(5 - r.rating)}</span>
                </p>
                <blockquote className="display-italic text-2xl leading-snug">“{r.body}”</blockquote>
                <p className="label mt-auto text-ash">
                  {r.client_name}
                  {r.source === 'google' ? ' · Google' : ''}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Preguntas */}
      {faqs.length > 0 && (
        <section className="wrap grid gap-12 pb-24 md:pb-40 lg:grid-cols-12" aria-labelledby="preguntas">
          <div className="lg:col-span-4">
            <p className="label mb-8 text-ash">Preguntas frecuentes</p>
            <h2 id="preguntas" className="display text-[clamp(2.8rem,5vw,5rem)]" data-split>
              Antes de <span className="display-italic">tu cita</span>
            </h2>
            <Link href="/contacto#preguntas" className="label link mt-8 inline-flex items-center gap-3">
              Todas las preguntas <Icon name="arrow" size={14} />
            </Link>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Accordion items={faqs.map(({ f, a }) => ({ id: f.id, title: f.question, body: a }))} />
          </div>
        </section>
      )}
    </>
  );
}
