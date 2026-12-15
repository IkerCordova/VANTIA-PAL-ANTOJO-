import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Gallery } from '@/components/portfolio/Gallery';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { getContent, worksByArtist } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { instagramHandle } from '@/lib/links';
import { COLOR_LABEL } from '@/lib/labels';
import { mediaSrc } from '@/lib/media';
import { pageMeta } from '@/lib/seo';
import { COLOR_MODES } from '@/lib/types';

export async function generateStaticParams() {
  const c = await getContent();
  return c.artists.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getContent();
  const a = c.artists.find((x) => x.slug === slug);
  if (!a) return {};
  return pageMeta({ title: `${a.name} · ${a.artistic_name}`, description: `${a.bio[0] ?? a.specialty} Obra, estilos y reservas.`, path: `/artistas/${a.slug}`, image: a.portrait ? mediaSrc(a.portrait) : undefined });
}

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getContent();
  const a = c.artists.find((x) => x.slug === slug);
  if (!a) notFound();
  const s = c.settings;
  const works = worksByArtist(c, a.id);
  const styles = a.style_ids.map((id) => c.styles.find((x) => x.id === id)).filter(Boolean) as typeof c.styles;
  const locations = c.locations.filter((l) => a.location_ids.includes(l.id));
  const socials = [
    a.socials.instagram && { label: instagramHandle(a.socials.instagram) ?? 'Instagram', icon: 'instagram' as const, href: a.socials.instagram },
    a.socials.tiktok && { label: 'TikTok', icon: 'tiktok' as const, href: a.socials.tiktok },
    a.socials.threads && { label: 'Threads', icon: 'threads' as const, href: a.socials.threads },
    a.socials.facebook && { label: 'Facebook', icon: 'facebook' as const, href: a.socials.facebook },
  ].filter(Boolean) as { label: string; icon: 'instagram' | 'tiktok' | 'threads' | 'facebook'; href: string }[];
  const styleSlug = (id: string) => c.styles.find((x) => x.id === id)?.slug ?? id;
  const colors = COLOR_MODES.filter((m) => works.some((w) => w.color_mode === m));

  return (
    <>
      <section className="wrap grid gap-12 pt-[calc(var(--header-h)+56px)] pb-20 md:pt-[calc(var(--header-h)+96px)] lg:grid-cols-12 lg:gap-8 lg:pb-32">
        <div className="lg:col-span-7">
          <p className="label mb-8 text-ash" data-reveal>
            {c.artists.length > 1 ? 'Artista' : 'El artista'} · {locations.map((l) => l.name).join(' — ')}
          </p>
          <h1 className="display text-[clamp(3.6rem,10vw,10rem)]" data-split>
            {a.name}
          </h1>
          <p className="display-italic mt-2 text-[clamp(2.2rem,5vw,4.5rem)] text-bone-2" data-reveal>
            {a.artistic_name}
          </p>
          <p className="label mt-10 text-bone-2" data-reveal>
            {a.specialty}
          </p>
        </div>
        {a.portrait && (
          <div className="lg:col-span-5">
            <div data-reveal="mask" className="relative aspect-[4/3.6] overflow-hidden">
              <Img media={a.portrait} fill priority sizes="(min-width: 1024px) 40vw, 100vw" />
            </div>
          </div>
        )}
      </section>

      <section className="wrap grid gap-12 border-t border-line py-16 md:py-24 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-5 text-xl leading-relaxed text-bone-2 lg:col-span-6" data-reveal>
          {a.bio.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <dl className="grid gap-px self-start bg-line sm:grid-cols-2 lg:col-span-5 lg:col-start-8">
          {[
            ['Experiencia', a.years_experience != null ? `${a.years_experience} años` : <Pending key="p" show={s.show_pending} />],
            ['Obras publicadas', String(works.length)],
            ['Estilos', styles.map((x) => x.name).join(', ')],
            ['Disponibilidad', a.availability_note ?? (a.accepts_bookings ? `Agenda abierta · ${locations.map((l) => l.name).join(' y ')}` : 'Agenda cerrada por ahora')],
            ...(a.sponsors.length ? [['Pro team', a.sponsors.join(', ')] as [string, string]] : []),
          ].map(([k, v]) => (
            <div key={k as string} className="bg-ink p-6">
              <dt className="label text-ash">{k}</dt>
              <dd className="mt-3 text-lg">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-6 lg:col-span-12 lg:flex-row lg:items-center lg:justify-between">
          <ul className="flex flex-wrap gap-3">
            {socials.map((x) => (
              <li key={x.href}>
                <a href={x.href} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 border border-line px-4 py-3 text-bone-2 transition-colors hover:border-bone hover:text-bone">
                  <Icon name={x.icon} size={15} /> {x.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/cotizar?artista=${a.slug}`} className="btn btn-line">
              Cotizar con {a.name.split(' ')[0]}
            </Link>
            {a.accepts_bookings && (
              <Link href={`/reservar?artista=${a.slug}`} className="btn btn-solid">
                Reservar con {a.name.split(' ')[0]} <Icon name="arrow" size={16} />
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="wrap pb-24 md:pb-36" aria-labelledby="galeria">
        <h2 id="galeria" className="display mb-12 text-[clamp(2.8rem,6vw,6rem)]" data-split>
          Galería <span className="display-italic">de {a.name.split(' ')[0]}</span>
        </h2>
        <Suspense>
          <Gallery
            items={works.map((w) => ({ slug: w.slug, title: w.title, meta: workMeta(c, w), image: w.image, styleSlugs: w.style_ids.map(styleSlug), artistSlug: a.slug, color: w.color_mode }))}
            styles={styles.filter((x) => works.some((w) => w.style_ids.includes(x.id))).map((x) => ({ value: x.slug, label: x.name }))}
            artists={[]}
            colors={colors.map((m) => ({ value: m, label: COLOR_LABEL[m] }))}
          />
        </Suspense>
      </section>
    </>
  );
}
