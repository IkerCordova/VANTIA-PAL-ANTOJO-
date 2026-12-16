import Link from 'next/link';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Icon } from '@/components/ui/Icon';
import { Pending } from '@/components/ui/Pending';
import { formatPhone, instagramDm, socialList, whatsappLink } from '@/lib/links';
import type { SiteContent } from '@/lib/types';

export function Footer({ content }: { content: SiteContent }) {
  const { settings: s, locations, artists } = content;
  const wa = whatsappLink(s, `Hola, vengo del sitio de ${s.brand_name}.`);
  const dm = instagramDm(s.instagram_url);
  const sponsors = [...new Set(artists.flatMap((a) => a.sponsors))];
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-line bg-ink">
      <section className="wrap grid gap-10 py-20 md:py-28 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <h2 className="display text-[clamp(3rem,9vw,8.5rem)]" data-split>
          Tu próxima pieza <span className="display-italic text-bone-2">empieza aquí.</span>
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end" data-reveal>
          <Link href="/cotizar" className="btn btn-solid" data-magnetic>
            <span data-magnetic-inner className="flex items-center gap-3">
              Diseñar mi tatuaje <ArrowSwap />
            </span>
          </Link>
          <Link href="/reservar" className="btn btn-line" data-magnetic>
            <span data-magnetic-inner>Reserva tu sesión</span>
          </Link>
        </div>
      </section>

      <div className="wrap grid gap-12 border-t border-line py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="label mb-5 text-ash">Sedes</p>
          <ul className="space-y-4">
            {locations.map((l) => (
              <li key={l.id}>
                <p className="text-lg">{l.name}</p>
                <p className="text-sm text-ash">{l.address ?? `${l.city}, ${l.state}`}</p>
                {!l.address && <Pending show={s.show_pending} className="mt-2">Dirección por confirmar</Pending>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-5 text-ash">Explorar</p>
          <ul className="space-y-2.5 text-bone-2">
            {[
              ['/experiencia', 'La experiencia'],
              ['/artistas', artists.length > 1 ? 'Artistas' : 'El artista'],
              ['/estilos', 'Estilos'],
              ['/portafolio', 'Galería'],
              ['/ink-lab', 'Ink Lab'],
              ['/cotizar', 'Tatuaje a medida'],
              ['/estudio', 'El estudio'],
              ['/cuidados', 'Cuidados'],
              ['/contacto', 'Contacto y preguntas'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="link hover:text-bone">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-5 text-ash">Contacto</p>
          <ul className="space-y-3 text-bone-2">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-bone">
                  <Icon name="whatsapp" size={16} /> {formatPhone(s.whatsapp!)}
                </a>
              </li>
            )}
            {dm && (
              <li>
                <a href={dm} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-bone">
                  <Icon name="instagram" size={16} /> Mensaje directo
                </a>
              </li>
            )}
            {s.email ? (
              <li>
                <a href={`mailto:${s.email}`} className="flex items-center gap-3 hover:text-bone">
                  <Icon name="mail" size={16} /> {s.email}
                </a>
              </li>
            ) : (
              <li>
                <Pending show={s.show_pending}>Correo por confirmar</Pending>
              </li>
            )}
          </ul>
          <ul className="mt-6 flex gap-4">
            {socialList(s).map((x) => (
              <li key={x.href}>
                <a href={x.href} target="_blank" rel="noopener noreferrer" aria-label={x.label} className="flex h-10 w-10 items-center justify-center border border-line text-bone-2 transition-colors hover:border-bone hover:text-bone">
                  <Icon name={x.icon} size={17} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        {sponsors.length > 0 && (
          <div>
            <p className="label mb-5 text-ash">Pro team</p>
            <ul className="space-y-2.5 text-bone-2">
              {sponsors.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="wrap flex flex-col gap-3 border-t border-line py-6 pb-[max(24px,env(safe-area-inset-bottom))] text-xs text-ash sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {s.brand_name}
          {s.studio_name ? ` · ${s.studio_name} Custom Tattoos` : ''}
        </p>
        <div className="flex gap-6">
          <Link href="/privacidad" className="link hover:text-bone">
            Aviso de privacidad
          </Link>
          <Link href="/admin" className="link hover:text-bone" prefetch={false}>
            Equipo
          </Link>
        </div>
      </div>
    </footer>
  );
}
