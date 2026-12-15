import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { WorkViewer } from '@/components/portfolio/WorkViewer';
import { getContent } from '@/lib/data/content';
import { workMeta } from '@/lib/format';
import { mediaSrc } from '@/lib/media';
import { pageMeta } from '@/lib/seo';

export async function generateStaticParams() {
  const c = await getContent();
  return c.works.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getContent();
  const w = c.works.find((x) => x.slug === slug);
  if (!w) return {};
  return pageMeta({ title: w.title, description: w.description ?? `${w.title}: ${workMeta(c, w)}. Os Chromatic.`, path: `/portafolio/${w.slug}`, image: mediaSrc(w.image) });
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getContent();
  const work = c.works.find((w) => w.slug === slug);
  if (!work) notFound();
  return (
    <div className="wrap pt-[calc(var(--header-h)+40px)] pb-24">
      <Link href="/portafolio" className="label link mb-10 inline-flex items-center gap-2 text-ash hover:text-bone">
        <Icon name="arrowLeft" size={14} /> Portafolio
      </Link>
      <WorkViewer c={c} work={work} />
    </div>
  );
}
