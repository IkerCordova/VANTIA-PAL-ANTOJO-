import type { Metadata } from 'next';
import { PageIntro } from '@/components/site/PageIntro';
import { QuoteConfigurator, type QuoteCatalog } from '@/components/quote/QuoteConfigurator';
import { getContent, getPricing, offeredStyles, worksByStyle } from '@/lib/data/content';
import { isSupabaseConfigured } from '@/lib/env';
import { pageMeta } from '@/lib/seo';
import { COLOR_MODES, type ColorMode } from '@/lib/types';
import { whatsappLink } from '@/lib/links';

export const metadata: Metadata = pageMeta({
  title: 'Cotiza tu tatuaje',
  description: 'Configura tu idea en 10 pasos —estilo, zona, tamaño, detalle, color, fechas y referencias— y recibe un folio con un estimado preliminar.',
  path: '/cotizar',
});

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function QuotePage({ searchParams }: { searchParams: Search }) {
  const [c, pricing, sp] = await Promise.all([getContent(), getPricing(), searchParams]);
  const s = c.settings;

  if (!s.quotes_enabled) {
    const wa = whatsappLink(s, 'Hola, quiero cotizar un tatuaje.');
    return (
      <PageIntro label="Cotizar" title={<>Cotizaciones <span className="display-italic">en pausa</span></>} lead="Por ahora el estudio recibe cotizaciones solo por mensaje directo.">
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-10">
            Escribir por WhatsApp
          </a>
        )}
      </PageIntro>
    );
  }

  // Una obra distinta por estilo cuando es posible.
  const used = new Set<string>();
  const styles = offeredStyles(c).map((st) => {
    const list = worksByStyle(c, st.id);
    const w = list.find((x) => !used.has(x.id)) ?? list[0];
    if (w) used.add(w.id);
    return { ...st, thumb: w?.image ?? null };
  });
  const colorSamples: QuoteCatalog['colorSamples'] = {};
  for (const mode of COLOR_MODES) {
    const w = c.works.find((x) => x.color_mode === mode);
    if (w) colorSamples[mode] = w.image;
  }

  const estilo = one(sp.estilo);
  const artista = one(sp.artista);
  const color = one(sp.color);
  const referencia = one(sp.referencia);
  const work = referencia ? c.works.find((w) => w.slug === referencia) : undefined;
  const initial: QuoteCatalog['initial'] = {};
  const style = estilo ? styles.find((x) => x.slug === estilo || x.id === estilo) : undefined;
  if (style) initial.styleId = style.id;
  const artist = artista ? c.artists.find((a) => a.slug === artista || a.id === artista) : undefined;
  if (artist) initial.artistId = artist.id;
  if (color && (COLOR_MODES as readonly string[]).includes(color)) initial.color = color as ColorMode;

  const catalog: QuoteCatalog = {
    settings: s,
    pricing,
    styles,
    artists: c.artists,
    locations: c.locations.filter((l) => l.is_active),
    colorSamples,
    referenceWork: work ? { slug: work.slug, title: work.title, image: work.image } : null,
    uploadsEnabled: isSupabaseConfigured,
    initial,
  };

  return (
    <>
      <PageIntro
        label="Cotizador · 10 pasos"
        title={
          <>
            Diseña <span className="display-italic">tu pieza</span>
          </>
        }
        lead="Responde con calma: cada respuesta ayuda al artista a entender tu idea. Al final recibes un folio y, si el estudio publica tarifas, un rango preliminar."
      />
      <QuoteConfigurator catalog={catalog} />
    </>
  );
}
