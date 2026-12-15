import { Motion } from '@/components/motion/Motion';
import { Cursor } from '@/components/site/Cursor';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { Intro } from '@/components/site/Intro';
import { getContent } from '@/lib/data/content';
import { socialList, whatsappLink } from '@/lib/links';
import { businessJsonLd } from '@/lib/seo';

export default async function SiteLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  const content = await getContent();
  const { settings, artists } = content;
  const nav = [
    { href: '/estudio', label: 'Estudio' },
    { href: '/artistas', label: artists.length > 1 ? 'Artistas' : 'Artista' },
    { href: '/estilos', label: 'Estilos' },
    { href: '/portafolio', label: 'Portafolio' },
    { href: '/cotizar', label: 'Cotizar' },
    { href: '/contacto', label: 'Contacto' },
  ];
  return (
    <div className="grain">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd(content)) }} />
      <Intro brand={settings.brand_name} studio={settings.studio_name} />
      <Header
        brand={settings.brand_name}
        nav={nav}
        socials={socialList(settings).map(({ label, href }) => ({ label, href }))}
        whatsappHref={whatsappLink(settings, `Hola, vengo del sitio de ${settings.brand_name}.`)}
      />
      <main id="contenido">{children}</main>
      {modal}
      <Footer content={content} />
      <Motion />
      <Cursor />
    </div>
  );
}
