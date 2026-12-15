import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/admin/fields';
import { WorkForm } from '@/components/admin/WorkForm';
import { Icon } from '@/components/ui/Icon';
import { adminCatalog } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Pieza' };

export default async function WorkEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ creada?: string }> }) {
  const [{ id }, sp, { db, staff }] = await Promise.all([params, searchParams, requireStaff()]);
  const isNew = id === 'nueva';
  const [cat, work] = await Promise.all([adminCatalog(db), isNew ? Promise.resolve({ data: null }) : db.from('works').select('*').eq('id', id).maybeSingle()]);
  if (!isNew && !work.data) notFound();
  return (
    <>
      <Link href="/admin/portafolio" className="label link mb-8 inline-flex items-center gap-2 text-ash">
        <Icon name="arrowLeft" size={14} /> Portafolio
      </Link>
      <PageHead title={isNew ? 'Nueva pieza' : work.data!.title} description={sp.creada ? 'Pieza creada.' : undefined}>
        {!isNew && work.data!.is_published && (
          <a href={`/portafolio/${work.data!.slug}`} target="_blank" className="label link text-ash">
            Ver en el sitio
          </a>
        )}
      </PageHead>
      <WorkForm work={work.data ?? undefined} artists={cat.artists} styles={cat.styles} canPickArtist={isAdminRole(staff?.role)} />
    </>
  );
}
