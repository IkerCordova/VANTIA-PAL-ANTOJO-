import { Motion } from '@/components/motion/Motion';
import { PageTransition } from '@/components/motion/PageTransition';
import { Cursor } from '@/components/site/Cursor';
import { Footer } from '@/components/site/Footer';
import { Header, type NavItem } from '@/components/site/Header';
import { Intro } from '@/components/site/Intro';
import { getContent, offeredStyles } from '@/lib/data/content';
import { citiesLabel } from '@/lib/format';
import { socialList, whatsappLink } from '@/lib/links';
import { businessJsonLd } from '@/lib/seo';

export default async function SiteLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  const content = await getContent();
  const { settings, artists, works } = content;
  const work = (slug: string) => works.find((w) => w.slug === slug)?.image ?? works[0]?.image ?? null;
  const nav: NavItem[] = [
    { href: '/experiencia', label: 'La experiencia', inline: true, image: work('criatura-y-hongos'), note: 'Del primer boceto al cuidado final' },
    { href: '/artistas', label: artists.length > 1 ? 'Artistas' : 'El artista', inline: true, image: artists[0]?.portrait ?? null, note: artists.map((a) => a.name).join(' · ') },
    { href: '/estilos', label: 'Estilos', image: work('calavera-y-flores'), note: offeredStyles(content).map((s) => s.name).join(' · ') },
    { href: '/portafolio', label: 'Galería', inline: true, image: work('pecho-ornamental'), note: `${works.length} piezas publicadas` },
    { href: '/ink-lab', label: 'Ink Lab', inline: true, image: work('craneo-de-serpiente'), note: 'Laboratorio interactivo de pigmento' },
    { href: '/cotizar', label: 'Tatuaje a medida', inline: true, image: work('bruno'), note: 'Configura tu pieza y recibe un folio' },
    { href: '/estudio', label: 'El estudio', image: content.studioMedia[0]?.image ?? work('cristo-en-oracion'), note: citiesLabel(content) },
    { href: '/reservar', label: 'Reservar', image: work('cristo-en-oracion'), note: 'Disponibilidad real de la agenda' },
  ];
  const secondary: NavItem[] = [
    { href: '/cuidados', label: 'Cuidados' },
    { href: '/contacto', label: 'Contacto y preguntas' },
    { href: '/privacidad', label: 'Privacidad' },
  ];
  return (
    <div className="grain">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd(content)) }} />
      <Intro brand={settings.brand_name} studio={settings.studio_name} cities={citiesLabel(content)} />
      <Header
        brand={settings.brand_name}
        nav={nav}
        secondary={secondary}
        locations={content.locations.filter((l) => l.is_active).map((l) => l.city)}
        socials={socialList(settings).map(({ label, href }) => ({ label, href }))}
        whatsappHref={whatsappLink(settings, `Hola, vengo del sitio de ${settings.brand_name}.`)}
      />
      <main id="contenido">{children}</main>
      {modal}
      <Footer content={content} />
      <PageTransition />
      <Motion />
      <Cursor />
    </div>
  );
}
