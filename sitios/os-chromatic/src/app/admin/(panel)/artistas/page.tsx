import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Badge, PageHead } from '@/components/admin/fields';
import { mediaSrc } from '@/lib/media';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import type { MediaRef } from '@/lib/types';

export const metadata: Metadata = { title: 'Artistas' };

export default async function ArtistsAdmin() {
  const { db, staff } = await requireStaff();
  if (!isAdminRole(staff?.role)) redirect(staff?.artistId ? `/admin/artistas/${staff.artistId}` : '/admin');
  const { data } = await db.from('artists').select('id, name, artistic_name, portrait, is_active, accepts_bookings').order('sort');
  return (
    <>
      <PageHead title="Artistas" description="Cada artista tiene su perfil, galería y agenda propios.">
        <Link href="/admin/artistas/nuevo" className="btn btn-solid">
          Nuevo artista
        </Link>
      </PageHead>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(data ?? []).map((a) => {
          const p = a.portrait as MediaRef | null;
          return (
            <li key={a.id}>
              <Link href={`/admin/artistas/${a.id}`} className="flex items-center gap-5 border border-line p-4 hover:bg-ink-2">
                <div className="h-20 w-16 shrink-0 overflow-hidden bg-ink-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p && <img src={mediaSrc(p)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg">{a.name}</p>
                  <p className="truncate text-sm text-ash">{a.artistic_name}</p>
                  <div className="mt-2 flex gap-1">
                    {!a.is_active && <Badge tone="dashed">Inactivo</Badge>}
                    {!a.accepts_bookings && <Badge tone="dashed">Sin reservas</Badge>}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
