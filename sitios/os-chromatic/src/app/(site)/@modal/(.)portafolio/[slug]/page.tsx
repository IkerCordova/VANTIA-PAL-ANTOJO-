import { notFound } from 'next/navigation';
import { WorkModal } from '@/components/portfolio/WorkModal';
import { WorkViewer } from '@/components/portfolio/WorkViewer';
import { getContent } from '@/lib/data/content';

export default async function WorkModalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getContent();
  const work = c.works.find((w) => w.slug === slug);
  if (!work) notFound();
  return (
    <WorkModal title={work.title}>
      <WorkViewer c={c} work={work} inModal />
    </WorkModal>
  );
}
