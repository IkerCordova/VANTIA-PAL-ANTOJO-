import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { DragScroller } from '@/components/ui/DragScroller';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { MANIFIESTO } from '@/content/guias';
import { getContent, worksByArtist, worksByStyle } from '@/lib/data/content';
import { durationText, workMeta } from '@/lib/format';
import { instagramHandle } from '@/lib/links';
import { mediaSrc } from '@/lib/media';
import { pageMeta } from '@/lib/seo';
import type { Work } from '@/lib/types';

export async function generateStaticParams() {
  const c = await getContent();
  return c.artists.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getContent();
  const a = c.artists.find((x) => x.slug === slug);
  if (!a) return {};
  return pageMeta({ title: `${a.name} · ${a.artistic_name}`, description: `${a.bio[0] ?? a.specialty} Obra, estilos, servicios y reservas.`, path: `/artistas/${a.slug}`, image: a.portrait ? mediaSrc(a.portrait) : undefined });
}

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getContent();
  const a = c.artists.find((x) => x.slug === slug);
  if (!a) notFound();
  const s = c.settings;
  const first = a.name.split(' ')[0];
  const works = worksByArtist(c, a.id);
  const styles = a.style_ids.map((id) => c.styles.find((x) => x.id === id)).filter(Boolean) as typeof c.styles;
  // Portada por especialidad: se asignan primero los estilos con menos obras para no repetir imagen.
  const covers = new Map<string, Work['image']>();
  {
    const used = new Set<string>();
    const pools = styles.map((st) => ({ id: st.id, pool: [...new Map([...works.filter((w) => w.style_ids.includes(st.id)), ...worksByStyle(c, st.id)].map((w) => [w.id, w])).values()] }));
    for (const { id, pool } of [...pools].sort((x, y) => x.pool.length - y.pool.length)) {
      const pick = pool.find((w) => !used.has(w.id)) ?? pool[0];
      if (pick) {
        used.add(pick.id);
        covers.set(id, pick.image);
      }
    }
  }
  const locations = c.locations.filter((l) => a.location_ids.includes(l.id));
  const socials = [
    a.socials.instagram && { label: instagramHandle(a.socials.instagram) ?? 'Instagram', icon: 'instagram' as const, href: a.socials.instagram },
    a.socials.tiktok && { label: 'TikTok', icon: 'tiktok' as const, href: a.socials.tiktok },
    a.socials.threads && { label: 'Threads', icon: 'threads' as const, href: a.socials.threads },
    a.socials.facebook && { label: 'Facebook', icon: 'facebook' as const, href: a.socials.facebook },
  ].filter(Boolean) as { label: string; icon: 'instagram' | 'tiktok' | 'threads' | 'facebook'; href: string }[];
  const ownManifesto = Boolean(a.manifesto);

  return (
    <>
      {/* 1 · Retrato */}
      <section className="relative isolate min-h-[100svh] overflow-hidden" aria-labelledby="artista-nombre">
        {a.portrait && (
          <div className="absolute inset-y-0 right-0 -z-10 w-full lg:w-[62%]">
            <div data-reveal="mask" className="absolute inset-0 overflow-hidden">
              <div data-parallax="0.12" className="absolute -inset-y-[8%] inset-x-0">
                <Img media={a.portrait} fill priority sizes="(min-width: 1024px) 62vw, 100vw" imgClassName="object-[50%_30%]" />
              </div>
            </div>
            <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-ink)_0%,color-mix(in_oklab,var(--color-ink)_55%,transparent)_35%,transparent_70%)] max-lg:bg-[linear-gradient(0deg,var(--color-ink)_15%,color-mix(in_oklab,var(--color-ink)_60%,transparent)_55%,color-mix(in_oklab,var(--color-ink)_30%,transparent))]" />
          </div>
        )}
        <div className="wrap flex min-h-[100svh] flex-col justify-end pt-[calc(var(--header-h)+40px)] pb-14 md:pb-20">
          <p className="label intro-rise mb-6 text-bone-2">
            {c.artists.length > 1 ? 'Artista' : 'El artista'} · {locations.map((l) => l.name).join(' — ')}
          </p>
          <h1 id="artista-nombre" className="display max-w-[12ch] text-[clamp(3.6rem,11vw,11.5rem)]" data-split>
            {a.name}
          </h1>
          <p className="display-italic intro-rise mt-3 text-[clamp(2rem,5vw,4.6rem)] text-bone-2 [--rise-delay:.3s]">{a.artistic_name}</p>
          <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="label max-w-md text-bone-2" data-reveal>
              {a.specialty}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row" data-reveal>
              {a.accepts_bookings && (
                <Link href={`/reservar?artista=${a.slug}`} className="btn btn-solid" data-magnetic>
                  <span data-magnetic-inner className="flex items-center gap-3">
                    Reservar con {first} <ArrowSwap />
                  </span>
                </Link>
              )}
              <Link href={`/cotizar?artista=${a.slug}`} className="btn btn-line" data-magnetic>
                <span data-magnetic-inner>Diseñar con {first}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2 · Manifiesto */}
      <section className="wrap border-t border-line py-24 md:py-40" aria-labelledby="manifiesto">
        <p id="manifiesto" className="label mb-10 text-ash">
          Manifiesto{ownManifesto ? '' : ` · ${s.brand_name}`}
        </p>
        <blockquote className="display text-[clamp(2.8rem,7.5vw,8rem)] leading-[0.95]" data-split>
          {ownManifesto ? (
            a.manifesto
          ) : (
            <>
              {MANIFIESTO.frase[0]} <span className="display-italic">{MANIFIESTO.frase[1]}</span> <span className="pigment-text display-italic">{MANIFIESTO.frase[2]}</span>
            </>
          )}
        </blockquote>
      </section>

      {/* 3 · Biografía */}
      <section className="wrap grid gap-12 pb-24 md:pb-36 lg:grid-cols-12 lg:gap-8" aria-labelledby="biografia">
        <div className="lg:col-span-6">
          <h2 id="biografia" className="label mb-8 text-ash">
            Biografía
          </h2>
          <div className="space-y-5 text-xl leading-relaxed text-bone-2 md:text-2xl" data-reveal>
            {a.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {socials.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-3">
              {socials.map((x) => (
                <li key={x.href}>
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 border border-line px-4 py-3 text-bone-2 transition-colors hover:border-bone hover:text-bone">
                    <Icon name={x.icon} size={15} /> {x.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <dl className="grid gap-px self-start bg-line sm:grid-cols-2 sm:[&>div:last-child:nth-child(odd)]:col-span-2 lg:col-span-5 lg:col-start-8" data-stagger>
          {[
            ['Experiencia', a.years_experience != null ? `${a.years_experience} años` : <Pending key="p" show={s.show_pending} />],
            ['Obras publicadas', String(works.length)],
            ['Sedes', locations.map((l) => l.name).join(' · ')],
            ['Disponibilidad', a.availability_note ?? (a.accepts_bookings ? 'Agenda abierta' : 'Agenda cerrada por ahora')],
            ...(a.sponsors.length ? [['Pro team', a.sponsors.join(', ')] as [string, string]] : []),
          ].map(([k, v]) => (
            <div key={k as string} className="bg-ink p-6">
              <dt className="label text-ash">{k}</dt>
              <dd className="mt-3 text-lg">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 4 · Especialidades */}
      {styles.length > 0 && (
        <section className="wrap pb-24 md:pb-36" aria-labelledby="especialidades">
          <h2 id="especialidades" className="display mb-12 text-[clamp(2.6rem,5.5vw,5.5rem)]" data-split>
            Especia<span className="display-italic">lidades</span>
          </h2>
          <ul className="grid grid-cols-2 border-t border-l border-line lg:grid-cols-5" data-stagger>
            {styles.map((st, i) => {
              const img = covers.get(st.id) ?? null;
              return (
                <li key={st.id} className="border-r border-b border-line">
                  <Link href={`/estilos?estilo=${st.slug}`} className="group flex h-full flex-col p-3 sm:p-5">
                    <div className="relative mb-5 aspect-[4/5] overflow-hidden bg-ink-2">
                      {img ? (
                        <Img media={img} fill sizes="(min-width: 1024px) 18vw, 50vw" imgClassName="grayscale transition-[filter,transform] duration-1000 ease-[var(--ease-luxe)] group-hover:scale-105 group-hover:grayscale-0" />
                      ) : (
                        <span className="display-italic absolute inset-0 flex items-center justify-center p-4 text-center text-3xl text-bone/25">{st.name}</span>
                      )}
                    </div>
                    <span className="index text-ash">{String(i + 1).padStart(2, '0')}</span>
                    <span className="display weight-shift mt-2 text-2xl sm:text-3xl">{st.name}</span>
                    <span className="mt-3 hidden text-sm leading-relaxed text-ash sm:block">{st.summary}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 5 · Portafolio */}
      {works.length > 0 && (
        <section className="pb-24 md:pb-36" aria-labelledby="obra-artista">
          <div className="wrap mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 id="obra-artista" className="display text-[clamp(2.6rem,5.5vw,5.5rem)]" data-split>
              Obra de <span className="display-italic">{first}</span>
            </h2>
            <Link href={`/portafolio?artista=${a.slug}#archivo`} className="label link inline-flex items-center gap-3 self-start md:self-auto">
              Verla en la galería <ArrowSwap size={14} />
            </Link>
          </div>
          <DragScroller label={`Obra de ${a.name}`}>
            {works.map((w, i) => (
              <Link key={w.id} href={`/portafolio/${w.slug}`} scroll={false} data-cursor="ver" draggable={false} className="group block w-[72vw] shrink-0 snap-start sm:w-auto">
                <div className="relative overflow-hidden sm:h-[56vh]" style={{ aspectRatio: `${w.image.width} / ${w.image.height}` }}>
                  <Img media={w.image} fill sizes="(min-width: 640px) 48vh, 72vw" imgClassName="pointer-events-none transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]" />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <p className="display-italic text-2xl">{w.title}</p>
                  <span className="index text-ash">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <p className="label mt-1.5 text-ash">{workMeta(c, w)}</p>
              </Link>
            ))}
            <div className="w-px shrink-0" aria-hidden />
          </DragScroller>
        </section>
      )}

      {/* 6 · Servicios */}
      {a.accepts_bookings && c.services.length > 0 && (
        <section className="wrap grid gap-12 pb-24 md:pb-36 lg:grid-cols-12 lg:gap-8" aria-labelledby="servicios">
          <div className="lg:col-span-4">
            <h2 id="servicios" className="display text-[clamp(2.6rem,5vw,5rem)]" data-split>
              Sesiones <span className="display-italic">disponibles</span>
            </h2>
            <p className="mt-6 text-bone-2" data-reveal>
              Elige el tipo de sesión y ve directo a los horarios libres de {first}.
            </p>
          </div>
          <ul className="border-t border-line lg:col-span-7 lg:col-start-6">
            {c.services.map((x) => (
              <li key={x.id} className="border-b border-line">
                <Link href={`/reservar?artista=${a.slug}&servicio=${x.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-6">
                  <span className="display weight-shift text-3xl md:text-4xl">{x.name}</span>
                  <span className="index text-bone-2">{durationText(x.duration_minutes)}</span>
                  <span className="text-sm leading-relaxed text-ash">{x.description}</span>
                  <span className="label inline-flex items-center gap-2 text-bone">
                    Reservar <ArrowSwap size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7 · Reserva */}
      <section className="relative overflow-hidden border-y border-line bg-ink-2" aria-labelledby="reserva-artista">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50 [background:radial-gradient(40%_70%_at_85%_50%,rgba(212,32,122,.22),transparent_70%),radial-gradient(30%_60%_at_70%_80%,rgba(106,47,224,.2),transparent_70%)]" />
        <div className="wrap relative flex flex-col gap-10 py-24 md:py-32 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="reserva-artista" className="display text-[clamp(3rem,8vw,8rem)]" data-split>
            Tu pieza, <span className="display-italic">con {first}.</span>
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row" data-reveal>
            {a.accepts_bookings && (
              <Link href={`/reservar?artista=${a.slug}`} className="btn btn-solid" data-magnetic>
                <span data-magnetic-inner className="flex items-center gap-3">
                  Reserva tu sesión <ArrowSwap />
                </span>
              </Link>
            )}
            <Link href={`/cotizar?artista=${a.slug}`} className="btn btn-line" data-magnetic>
              <span data-magnetic-inner>Diseñar mi tatuaje</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
