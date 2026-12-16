import type { Metadata } from 'next';
import Link from 'next/link';
import { ExperienceStory, type ExperienceMedia } from '@/components/experience/ExperienceStory';
import { PageIntro } from '@/components/site/PageIntro';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { EXPERIENCIA } from '@/content/experiencia';
import { CUIDADOS } from '@/content/guias';
import { getContent } from '@/lib/data/content';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'La experiencia',
  description: 'Del primer boceto al cuidado final: descubre, imagina, diseña, consulta, crea y cuida tu tatuaje con Os Chromatic.',
  path: '/experiencia',
});

export default async function ExperiencePage() {
  const c = await getContent();
  const bySlug = (slug: string) => c.works.find((w) => w.slug === slug)?.image;
  const pick = (slugs: string[], n: number) => {
    const chosen = slugs.map(bySlug).filter((m) => m != null);
    for (const w of c.works) if (chosen.length < n && !chosen.includes(w.image)) chosen.push(w.image);
    return chosen.slice(0, n);
  };
  const fan = pick(['pecho-ornamental', 'calavera-y-flores', 'craneo-de-serpiente'], 3);
  const artist = c.artists[0] ?? null;
  const consult = c.services.find((s) => s.slug === 'consulta' && s.is_active) ?? null;
  const media: ExperienceMedia = {
    fan,
    portrait: artist?.portrait ?? null,
    artistName: artist?.name ?? null,
    consult: consult ? { name: consult.name, minutes: consult.duration_minutes } : null,
    create: bySlug('cristo-en-oracion') ?? c.works.find((w) => !fan.includes(w.image))?.image ?? null,
    care: CUIDADOS.map((x) => x.periodo),
  };
  // Sin servicio de consulta, la etapa 04 lleva a escribir al estudio.
  const stages = EXPERIENCIA.map((s) => (s.id === 'consulta' && !consult ? { ...s, cta: { href: '/contacto', label: 'Escribir al estudio' } } : s));

  return (
    <>
      <PageIntro
        label="La experiencia"
        title={
          <>
            Del primer boceto <span className="display-italic">al cuidado final</span>
          </>
        }
        lead="Seis etapas, cada una con su herramienta real: de la primera imagen que te mueve a la piel que sana."
      />
      <ExperienceStory stages={stages} media={media} />
      <section className="wrap border-t border-line py-24 md:py-36" aria-labelledby="empieza">
        <p className="label mb-8 text-ash">Tu turno</p>
        <h2 id="empieza" className="display max-w-[12ch] text-[clamp(3rem,8vw,8rem)] leading-[0.9]" data-split>
          Empieza por <span className="display-italic">tu idea.</span>
        </h2>
        <div className="mt-12 flex flex-wrap gap-3" data-reveal>
          <Link href="/cotizar" className="btn btn-solid" data-magnetic>
            <span>Diseñar mi tatuaje</span> <ArrowSwap />
          </Link>
          <Link href="/reservar" className="btn btn-line">
            Reservar una sesión
          </Link>
        </div>
      </section>
    </>
  );
}
