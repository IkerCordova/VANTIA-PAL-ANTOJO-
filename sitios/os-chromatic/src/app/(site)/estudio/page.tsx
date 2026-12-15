import type { Metadata } from 'next';
import Link from 'next/link';
import { PageIntro } from '@/components/site/PageIntro';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { HIGIENE } from '@/content/guias';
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
  const [lead, ...rest] = c.studioMedia;
  const missing = (['reception', 'station', 'private', 'equipment'] as const).filter((k) => !c.studioMedia.some((m) => m.category === k));
  const proceso = [
    { t: 'Cotiza tu idea', d: 'Describe estilo, zona, tamaño y referencias. Recibes un folio y una estimación orientativa.' },
    { t: 'Propuesta', d: 'El artista revisa tu solicitud y te responde con precio, número de sesiones y fechas.' },
    { t: 'Reserva', d: s.deposit_required ? 'Eliges horario en la agenda real y apartas la fecha con un depósito.' : 'Eliges horario en la agenda real; la cita queda firme cuando el estudio la aprueba.' },
    { t: 'Sesión', d: 'Diseño final sobre tu piel, ajustes en el momento y trabajo con material de un solo uso.' },
    { t: 'Cuidados', d: 'Te llevas la guía de cicatrización y un canal directo para dudas durante el proceso.' },
  ];

  return (
    <>
      <PageIntro label="El estudio" title={<>{s.studio_name ?? s.brand_name} <span className="display-italic">Custom tattoos</span></>} lead={s.description} />

      {lead && (
        <section className="wrap pb-20 md:pb-28" aria-label="Fotografías del estudio">
          <figure>
            <div data-reveal="mask" className="relative aspect-[16/10] overflow-hidden md:aspect-[21/9]">
              <div data-parallax="0.1" className="absolute -inset-y-[8%] inset-x-0">
                <Img media={lead.image} fill priority sizes="100vw" />
              </div>
            </div>
            <figcaption className="label mt-4 flex flex-wrap items-center justify-between gap-3 text-ash">
              <span>
                {STUDIO_MEDIA_LABEL[lead.category]} — {lead.caption}
              </span>
              {missing.length > 0 && <Pending show={s.show_pending}>Fotos de {missing.map((m) => STUDIO_MEDIA_LABEL[m].toLowerCase()).join(', ')} por confirmar</Pending>}
            </figcaption>
          </figure>
          {rest.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
              {rest.map((m) => (
                <li key={m.id} data-reveal>
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Img media={m.image} fill sizes="(min-width: 768px) 31vw, 48vw" />
                  </div>
                  <p className="label mt-3 text-ash">
                    {STUDIO_MEDIA_LABEL[m.category]}
                    {m.caption ? ` — ${m.caption}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="border-y border-line bg-ink-2" aria-labelledby="experiencia">
        <div className="wrap py-20 md:py-28">
          <h2 id="experiencia" className="display mb-14 text-[clamp(2.6rem,5vw,5rem)]" data-split>
            La experiencia, <span className="display-italic">paso a paso</span>
          </h2>
          <ol className="grid gap-px bg-line md:grid-cols-5" data-stagger>
            {proceso.map((p, i) => (
              <li key={p.t} className="flex flex-col bg-ink-2 p-6 md:min-h-[260px]">
                <span className="label text-ash">{String(i + 1).padStart(2, '0')}</span>
                <p className="display-italic mt-auto pt-10 text-2xl">{p.t}</p>
                <p className="mt-3 text-sm leading-relaxed text-ash">{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {sponsors.length > 0 && (
        <section className="wrap grid gap-10 py-20 md:py-28 lg:grid-cols-12" aria-labelledby="materiales">
          <div className="lg:col-span-5">
            <p className="label mb-6 text-ash">Materiales</p>
            <h2 id="materiales" className="display text-[clamp(2.6rem,5vw,5rem)]" data-split>
              Pro <span className="display-italic">team</span>
            </h2>
            <p className="mt-6 max-w-md text-bone-2">Marcas que patrocinan el trabajo de {c.artists[0]?.name ?? s.brand_name}.</p>
          </div>
          <ul className="grid grid-cols-2 gap-px self-end bg-line lg:col-span-6 lg:col-start-7">
            {sponsors.map((x) => (
              <li key={x} className="display bg-ink p-6 text-2xl md:p-8 md:text-3xl">
                {x}
              </li>
            ))}
          </ul>
        </section>
      )}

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
