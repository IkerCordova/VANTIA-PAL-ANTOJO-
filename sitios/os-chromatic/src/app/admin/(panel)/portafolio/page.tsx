import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, PageHead } from '@/components/admin/fields';
import { mediaSrc } from '@/lib/media';
import { adminCatalog } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import type { MediaRef } from '@/lib/types';

export const metadata: Metadata = { title: 'Portafolio' };

export default async function PortfolioAdmin() {
  const { db, staff } = await requireStaff();
  let q = db.from('works').select('id, title, slug, artist_id, image, is_published, is_featured, sort').order('sort').order('created_at', { ascending: false });
  if (!isAdminRole(staff?.role) && staff?.artistId) q = q.eq('artist_id', staff.artistId);
  const [{ data }, cat] = await Promise.all([q, adminCatalog(db)]);
  return (
    <>
      <PageHead title="Portafolio" description="Las piezas publicadas aparecen en el sitio al guardar.">
        <Link href="/admin/portafolio/nueva" className="btn btn-solid">
          Nueva pieza
        </Link>
      </PageHead>
      {!data?.length ? (
        <Empty>Aún no hay piezas.</Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {data.map((w) => {
            const img = w.image as MediaRef;
            return (
              <li key={w.id}>
                <Link href={`/admin/portafolio/${w.id}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden border border-line" style={{ backgroundColor: img.color ?? undefined }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaSrc(img)} alt={img.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                      {!w.is_published && <Badge tone="solid">Oculta</Badge>}
                      {w.is_featured && <Badge>Destacada</Badge>}
                      {img.provisional && <Badge tone="dashed">Provisional</Badge>}
                    </div>
                  </div>
                  <p className="mt-2 truncate">{w.title}</p>
                  <p className="truncate text-xs text-ash">{cat.artist.get(w.artist_id)?.name}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
