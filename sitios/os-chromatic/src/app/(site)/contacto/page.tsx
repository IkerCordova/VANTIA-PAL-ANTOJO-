import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/contact/ContactForm';
import { PageIntro } from '@/components/site/PageIntro';
import { Accordion } from '@/components/ui/Accordion';
import { Icon } from '@/components/ui/Icon';
import { Pending } from '@/components/ui/Pending';
import { faqAnswer, getContent } from '@/lib/data/content';
import { WEEKDAY_LABEL } from '@/lib/labels';
import { formatPhone, instagramDm, socialList, whatsappLink } from '@/lib/links';
import { formatMoney } from '@/lib/pricing/engine';
import { pageMeta } from '@/lib/seo';
import type { Location } from '@/lib/types';

export const metadata: Metadata = pageMeta({
  title: 'Contacto y ubicación',
  description: 'Sedes de Os Chromatic en Tepic y Guadalajara, WhatsApp, Instagram, TikTok y preguntas frecuentes.',
  path: '/contacto',
});

function mapEmbed(l: Location) {
  if (l.lat != null && l.lng != null) return `https://www.google.com/maps?q=${l.lat},${l.lng}&z=16&output=embed`;
  if (l.address) return `https://www.google.com/maps?q=${encodeURIComponent(`${l.address}, ${l.city}, ${l.state}`)}&output=embed`;
  return null;
}

export default async function ContactPage() {
  const c = await getContent();
  const s = c.settings;
  const wa = whatsappLink(s, `Hola, vengo del sitio de ${s.brand_name}.`);
  const dm = instagramDm(s.instagram_url);
  const faqs = c.faqs.map((f) => ({ f, a: faqAnswer(f, s, (n) => formatMoney(n, s.currency)) })).filter(({ a }) => a || s.show_pending);

  return (
    <>
      <PageIntro label="Contacto" title={<>Hablemos <span className="display-italic">de tu pieza</span></>} lead="Escríbenos por el canal que prefieras. Para cotizar o reservar, los formularios del sitio te dan un folio y llevan tu solicitud directo a la agenda del estudio." />

      <section className="wrap" aria-label="Canales">
        <div className="grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">
        {[
          wa && { icon: 'whatsapp' as const, label: 'WhatsApp', value: formatPhone(s.whatsapp!), href: wa },
          dm && { icon: 'instagram' as const, label: 'Instagram', value: 'Mensaje directo', href: dm },
          s.email && { icon: 'mail' as const, label: 'Correo', value: s.email, href: `mailto:${s.email}` },
          s.phone && { icon: 'phone' as const, label: 'Teléfono', value: s.phone, href: `tel:${s.phone.replace(/\s/g, '')}` },
          ...socialList(s)
            .filter((x) => x.icon !== 'instagram')
            .map((x) => ({ icon: x.icon, label: x.label, value: 'Ver perfil', href: x.href })),
        ]
          .filter(Boolean)
          .map((ch) => {
            const x = ch as { icon: 'whatsapp'; label: string; value: string; href: string };
            return (
              <a key={x.href} href={x.href} target={x.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="group flex items-center justify-between gap-6 border-b border-r border-line p-7 transition-colors hover:bg-ink-2">
                <span>
                  <span className="label flex items-center gap-3 text-ash">
                    <Icon name={x.icon} size={16} /> {x.label}
                  </span>
                  <span className="mt-3 block text-xl">{x.value}</span>
                </span>
                <Icon name="arrowUpRight" size={18} className="text-ash transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-bone" />
              </a>
            );
          })}
        </div>
      </section>

      <section className="wrap grid gap-16 py-20 md:py-28 lg:grid-cols-2" aria-labelledby="sedes">
        <div>
          <h2 id="sedes" className="display mb-10 text-[clamp(2.6rem,5vw,5rem)]" data-split>
            Sedes
          </h2>
          <ul className="space-y-12">
            {c.locations.map((l) => {
              const map = mapEmbed(l);
              return (
                <li key={l.id} className="border-t border-line pt-8">
                  <p className="display-italic text-4xl">{l.name}</p>
                  <p className="mt-2 text-bone-2">{l.address ?? `${l.city}, ${l.state}`}</p>
                  {!l.address && <Pending show={s.show_pending} className="mt-3">Dirección por confirmar</Pending>}
                  <div className="mt-6">
                    <p className="label mb-3 text-ash">Horario</p>
                    {l.hours?.length ? (
                      <ul className="grid max-w-sm gap-1.5 text-bone-2">
                        {l.hours.map((h, i) => (
                          <li key={i} className="flex justify-between gap-6">
                            <span>{WEEKDAY_LABEL[h.weekday]}</span>
                            <span>
                              {h.open}–{h.close}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Pending show={s.show_pending}>Horario por confirmar</Pending>
                    )}
                  </div>
                  {map && (
                    <div className="mt-8 aspect-[16/10] overflow-hidden border border-line">
                      <iframe title={`Mapa de ${l.name}`} src={map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-full w-full grayscale invert-[.92] contrast-[1.1]" />
                    </div>
                  )}
                  {(l.maps_url || l.address) && (
                    <a href={l.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.address}, ${l.city}`)}`} target="_blank" rel="noopener noreferrer" className="label link mt-5 inline-flex items-center gap-2">
                      <Icon name="pin" size={14} /> Cómo llegar
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h2 className="display mb-10 text-[clamp(2.6rem,5vw,5rem)]" data-split>
            Escríbenos
          </h2>
          <ContactForm fallbackHref={wa ?? dm} />
          <div className="mt-14 flex flex-col gap-3 border-t border-line pt-10 sm:flex-row">
            <Link href="/reservar" className="btn btn-solid">
              Reservar una sesión <Icon name="arrow" size={16} />
            </Link>
            <Link href="/cotizar" className="btn btn-line">
              Cotizar mi idea
            </Link>
          </div>
        </div>
      </section>

      <section id="preguntas" className="wrap grid scroll-mt-24 gap-12 border-t border-line py-20 md:py-28 lg:grid-cols-12" aria-labelledby="faq">
        <div className="lg:col-span-4">
          <p className="label mb-8 text-ash">Preguntas frecuentes</p>
          <h2 id="faq" className="display text-[clamp(2.6rem,5vw,5rem)]" data-split>
            Todo <span className="display-italic">lo que preguntan</span>
          </h2>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <Accordion items={faqs.map(({ f, a }) => ({ id: f.id, title: f.question, body: a ?? <Pending show>Respuesta por confirmar con el estudio</Pending> }))} />
        </div>
      </section>
    </>
  );
}
