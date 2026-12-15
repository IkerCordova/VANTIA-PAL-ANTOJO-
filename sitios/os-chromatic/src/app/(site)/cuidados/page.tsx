import type { Metadata } from 'next';
import Link from 'next/link';
import { AftercareTimeline } from '@/components/site/AftercareTimeline';
import { PageIntro } from '@/components/site/PageIntro';
import { Icon } from '@/components/ui/Icon';
import { Pending } from '@/components/ui/Pending';
import { CUIDADOS, EVITAR, SENALES_ALERTA } from '@/content/guias';
import { getContent } from '@/lib/data/content';
import { whatsappLink } from '@/lib/links';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Cuidados del tatuaje',
  description: 'Guía de cuidados después de tatuarte: primeras horas, primeros días, cicatrización, qué evitar y señales de alerta.',
  path: '/cuidados',
});

export default async function AftercarePage() {
  const { settings: s } = await getContent();
  const wa = whatsappLink(s, 'Hola, tengo una duda sobre el cuidado de mi tatuaje.');
  return (
    <>
      <PageIntro label="Cuidados posteriores" title={<>Después <span className="display-italic">de la aguja</span></>} lead="La cicatrización decide cómo se verá tu tatuaje por años. Recorre cada etapa; ante cualquier duda, sigue siempre las indicaciones de tu artista." />

      <section className="wrap pb-24 md:pb-36" aria-label="Etapas">
        <AftercareTimeline steps={CUIDADOS} />
      </section>

      <section className="border-y border-line bg-ink-2" aria-labelledby="evitar">
        <div className="wrap py-20 md:py-28">
          <h2 id="evitar" className="display mb-12 text-[clamp(2.6rem,5vw,5rem)]" data-split>
            Qué <span className="display-italic">evitar</span>
          </h2>
          <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3" data-stagger>
            {EVITAR.map((e) => (
              <li key={e.titulo} className="bg-ink-2 p-7">
                <p className="display-italic text-2xl">{e.titulo}</p>
                <p className="mt-3 leading-relaxed text-ash">{e.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap grid gap-12 py-20 md:py-28 lg:grid-cols-12" aria-labelledby="alerta">
        <div className="lg:col-span-5">
          <p className="label mb-6 flex items-center gap-3 text-bone">
            <Icon name="alert" size={16} /> Señales de alerta
          </p>
          <h2 id="alerta" className="display text-[clamp(2.4rem,4.5vw,4.5rem)]" data-split>
            Cuándo buscar <span className="display-italic">atención médica</span>
          </h2>
          <p className="mt-6 text-bone-2">Si notas cualquiera de estas señales, acude con un profesional de la salud y avísale a tu artista.</p>
        </div>
        <ul className="border-t border-bone/40 lg:col-span-6 lg:col-start-7">
          {SENALES_ALERTA.map((x) => (
            <li key={x} className="flex gap-5 border-b border-line py-5 text-lg text-bone-2">
              <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-bone" />
              {x}
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap grid gap-10 border-t border-line py-20 md:grid-cols-2" aria-labelledby="retoques">
        <div>
          <h2 id="retoques" className="label mb-5 text-ash">
            Política de retoques
          </h2>
          {s.touch_up_policy ? <p className="text-lg leading-relaxed text-bone-2">{s.touch_up_policy}</p> : <Pending show={s.show_pending}>Política de retoques por confirmar</Pending>}
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              <Icon name="whatsapp" size={16} /> Consultar por WhatsApp
            </a>
          )}
          <Link href="/estudio#higiene" className="btn btn-line">
            Higiene y seguridad
          </Link>
        </div>
        <p className="text-sm text-ash md:col-span-2">Esta guía es orientativa y no sustituye la valoración de un profesional de la salud.</p>
      </section>
    </>
  );
}
